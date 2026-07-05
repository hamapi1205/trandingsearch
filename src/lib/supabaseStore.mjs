import { env, isSupabaseConfigured } from './config.mjs';

function headers(extra = {}) {
  return {
    apikey: env.supabaseServiceRoleKey,
    Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

async function request(path, options = {}) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured.');
  }

  const base = env.supabaseUrl.replace(/\/$/, '');
  const response = await fetch(`${base}/rest/v1/${path}`, {
    ...options,
    headers: headers(options.headers)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase ${response.status}: ${text}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function upsertTrend(input) {
  const rows = await request('trend_items?on_conflict=url', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      source: input.source || 'manual',
      source_id: input.source_id || input.url,
      title: input.title || 'Untitled trend',
      summary: input.summary || '',
      url: input.url || '',
      category: input.category || 'general',
      author: input.author || '',
      score: Number(input.score || 0),
      comments: Number(input.comments || 0),
      raw: input.raw || {},
      collected_at: input.collected_at || new Date().toISOString()
    })
  });
  return rows[0];
}

export async function listTrends(limit = 50) {
  return request(
    `trend_items?select=*&order=score.desc&order=created_at.desc&limit=${limit}`
  );
}

export async function getTrend(id) {
  const rows = await request(`trend_items?select=*&id=eq.${encodeURIComponent(id)}&limit=1`);
  return rows[0] || null;
}

export async function saveAnalysis(input) {
  const rows = await request('trend_analyses', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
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
      raw: input.raw || {}
    })
  });
  return rows[0];
}

export async function listAnalyses(trendId = null) {
  const filter = trendId ? `&trend_id=eq.${encodeURIComponent(trendId)}` : '';
  return request(`trend_analyses?select=*&order=created_at.desc${filter}`);
}

export async function getAnalysis(id) {
  const rows = await request(
    `trend_analyses?select=*&id=eq.${encodeURIComponent(id)}&limit=1`
  );
  return rows[0] || null;
}

export async function savePackage(input) {
  const rows = await request('content_packages', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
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
      raw: input.raw || {}
    })
  });
  return rows[0];
}

export async function listPackages(limit = 30) {
  return request(`content_packages?select=*&order=created_at.desc&limit=${limit}`);
}
