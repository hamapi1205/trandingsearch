import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { URL } from 'node:url';
import { env, rootDir } from './lib/config.mjs';
import { demoTrends } from './lib/demo.mjs';
import { fetchRedditTrends } from './lib/reddit.mjs';
import {
  activeAiMode,
  analyzeTrend,
  generateContentPackage
} from './lib/ai.mjs';
import {
  getAnalysis,
  getTrend,
  listAnalyses,
  listPackages,
  listTrends,
  saveAnalysis,
  savePackage,
  storageMode,
  upsertTrend
} from './lib/store.mjs';

const publicDir = path.join(rootDir, 'public');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

function sendError(res, error, status = 500) {
  sendJson(res, status, {
    ok: false,
    error: error.message || String(error)
  });
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  return JSON.parse(raw);
}

async function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.normalize(path.join(publicDir, safePath));
  if (!filePath.startsWith(publicDir)) {
    sendJson(res, 403, { ok: false, error: 'Forbidden' });
    return;
  }

  try {
    const file = await fs.readFile(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': contentTypes[ext] || 'application/octet-stream'
    });
    res.end(file);
  } catch (error) {
    if (error.code === 'ENOENT') {
      sendJson(res, 404, { ok: false, error: 'Not found' });
      return;
    }
    throw error;
  }
}

async function seedDemo() {
  const saved = [];
  for (const trend of demoTrends) {
    saved.push(await upsertTrend(trend));
  }
  return saved;
}

async function importRedditAndAnalyze() {
  const trends = await fetchRedditTrends();
  const saved = [];
  for (const trend of trends) {
    saved.push(await upsertTrend(trend));
  }

  const toAnalyze = saved
    .toSorted((a, b) => Number(b.score || 0) - Number(a.score || 0))
    .slice(0, Math.max(0, env.autoAnalyzeLimit));

  const analyses = [];
  for (const trend of toAnalyze) {
    const analysis = await analyzeTrend(trend);
    analyses.push(
      await saveAnalysis({
        ...analysis,
        trend_id: trend.id
      })
    );
  }

  return { saved, analyses };
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      storage: storageMode(),
      ai: activeAiMode()
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/trends') {
    sendJson(res, 200, { ok: true, items: await listTrends(80) });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/analyses') {
    const trendId = url.searchParams.get('trend_id');
    sendJson(res, 200, { ok: true, items: await listAnalyses(trendId) });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/packages') {
    sendJson(res, 200, { ok: true, items: await listPackages(50) });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/seed') {
    const items = await seedDemo();
    sendJson(res, 200, { ok: true, items });
    return;
  }

  if (
    req.method === 'POST' &&
    (url.pathname === '/api/import-reddit' || url.pathname === '/api/cron/reddit')
  ) {
    if (url.pathname === '/api/cron/reddit' && env.cronSecret) {
      const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
      const querySecret = url.searchParams.get('secret');
      if (token !== env.cronSecret && querySecret !== env.cronSecret) {
        sendJson(res, 401, { ok: false, error: 'Invalid cron secret.' });
        return;
      }
    }

    const result = await importRedditAndAnalyze();
    sendJson(res, 200, {
      ok: true,
      imported: result.saved.length,
      analyzed: result.analyses.length,
      items: result.saved,
      analyses: result.analyses
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/analyze') {
    const body = await readBody(req);
    const trend = await getTrend(body.trendId);
    if (!trend) {
      sendJson(res, 404, { ok: false, error: 'Trend not found.' });
      return;
    }
    const analysis = await analyzeTrend(trend);
    const saved = await saveAnalysis({ ...analysis, trend_id: trend.id });
    sendJson(res, 200, { ok: true, item: saved });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/package') {
    const body = await readBody(req);
    const trend = await getTrend(body.trendId);
    if (!trend) {
      sendJson(res, 404, { ok: false, error: 'Trend not found.' });
      return;
    }

    let analysis = body.analysisId ? await getAnalysis(body.analysisId) : null;
    if (!analysis) {
      const analyses = await listAnalyses(trend.id);
      analysis = analyses[0] || (await saveAnalysis({ ...(await analyzeTrend(trend)), trend_id: trend.id }));
    }

    const contentPackage = await generateContentPackage(
      trend,
      analysis,
      body.platform || 'instagram_reels'
    );
    const saved = await savePackage({
      ...contentPackage,
      trend_id: trend.id,
      analysis_id: analysis.id
    });
    sendJson(res, 200, { ok: true, item: saved });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/demo-run') {
    const trends = await seedDemo();
    const trend = trends.toSorted((a, b) => Number(b.score || 0) - Number(a.score || 0))[0];
    const analysis = await saveAnalysis({
      ...(await analyzeTrend(trend)),
      trend_id: trend.id
    });
    const contentPackage = await savePackage({
      ...(await generateContentPackage(trend, analysis, 'instagram_reels')),
      trend_id: trend.id,
      analysis_id: analysis.id
    });
    sendJson(res, 200, { ok: true, trend, analysis, package: contentPackage });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'API route not found.' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    await serveStatic(req, res, url.pathname);
  } catch (error) {
    sendError(res, error);
  }
});

server.listen(env.port, () => {
  console.log(`Trendbridge AI MVP running at http://localhost:${env.port}`);
  console.log(`Storage: ${storageMode()} | AI: ${activeAiMode()}`);
});
