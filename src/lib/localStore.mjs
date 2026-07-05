import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { rootDir } from './config.mjs';

const dbPath = path.join(rootDir, 'data', 'db.json');

const emptyDb = {
  trend_items: [],
  trend_analyses: [],
  content_packages: []
};

async function readDb() {
  try {
    const raw = await fs.readFile(dbPath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      trend_items: parsed.trend_items || [],
      trend_analyses: parsed.trend_analyses || [],
      content_packages: parsed.content_packages || []
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeDb(emptyDb);
    return structuredClone(emptyDb);
  }
}

async function writeDb(db) {
  await fs.mkdir(path.dirname(dbPath), { recursive: true });
  await fs.writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
}

function newId(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

function now() {
  return new Date().toISOString();
}

export async function upsertTrend(input) {
  const db = await readDb();
  const existingIndex = db.trend_items.findIndex((item) => {
    if (input.url && item.url === input.url) return true;
    return item.source === input.source && item.source_id === input.source_id;
  });

  const row = {
    id: existingIndex >= 0 ? db.trend_items[existingIndex].id : newId('trend'),
    source: input.source || 'manual',
    source_id: input.source_id || input.url || newId('source'),
    title: input.title || 'Untitled trend',
    summary: input.summary || '',
    url: input.url || '',
    category: input.category || 'general',
    author: input.author || '',
    score: Number(input.score || 0),
    comments: Number(input.comments || 0),
    raw: input.raw || {},
    collected_at: input.collected_at || now(),
    created_at:
      existingIndex >= 0 ? db.trend_items[existingIndex].created_at : now(),
    updated_at: now()
  };

  if (existingIndex >= 0) db.trend_items[existingIndex] = row;
  else db.trend_items.push(row);

  await writeDb(db);
  return row;
}

export async function listTrends(limit = 50) {
  const db = await readDb();
  return db.trend_items
    .toSorted((a, b) => {
      const scoreDiff = Number(b.score || 0) - Number(a.score || 0);
      if (scoreDiff) return scoreDiff;
      return String(b.created_at).localeCompare(String(a.created_at));
    })
    .slice(0, limit);
}

export async function getTrend(id) {
  const db = await readDb();
  return db.trend_items.find((item) => item.id === id) || null;
}

export async function saveAnalysis(input) {
  const db = await readDb();
  const row = {
    id: newId('analysis'),
    trend_id: input.trend_id,
    provider: input.provider || 'demo',
    model: input.model || 'demo',
    virality_score: Number(input.virality_score || 0),
    audience: input.audience || '',
    angle: input.angle || '',
    trend_summary: input.trend_summary || '',
    why_now: input.why_now || '',
    hooks: input.hooks || [],
    risks: input.risks || [],
    recommended_format: input.recommended_format || '',
    raw: input.raw || {},
    created_at: now()
  };
  db.trend_analyses.push(row);
  await writeDb(db);
  return row;
}

export async function listAnalyses(trendId = null) {
  const db = await readDb();
  return db.trend_analyses
    .filter((item) => !trendId || item.trend_id === trendId)
    .toSorted((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

export async function getAnalysis(id) {
  const db = await readDb();
  return db.trend_analyses.find((item) => item.id === id) || null;
}

export async function savePackage(input) {
  const db = await readDb();
  const row = {
    id: newId('package'),
    trend_id: input.trend_id,
    analysis_id: input.analysis_id || null,
    platform: input.platform || 'instagram_reels',
    title: input.title || '',
    hook: input.hook || '',
    caption: input.caption || '',
    hashtags: input.hashtags || [],
    narration_text: input.narration_text || '',
    subtitle_text: input.subtitle_text || '',
    carousel_slides: input.carousel_slides || [],
    broll_shots: input.broll_shots || [],
    cta: input.cta || '',
    production_notes: input.production_notes || '',
    raw: input.raw || {},
    created_at: now()
  };
  db.content_packages.push(row);
  await writeDb(db);
  return row;
}

export async function listPackages(limit = 30) {
  const db = await readDb();
  return db.content_packages
    .toSorted((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, limit);
}
