import { env, isGeminiConfigured } from './config.mjs';
import { callGeminiJson } from './gemini.mjs';
import { demoAnalysis, demoPackage } from './demo.mjs';

function trendPayload(trend) {
  return {
    title: trend.title,
    summary: trend.summary,
    url: trend.url,
    category: trend.category,
    score: trend.score,
    comments: trend.comments,
    source: trend.source,
    author: trend.author
  };
}

export function activeAiMode() {
  if (env.aiProvider === 'gemini' && isGeminiConfigured()) return 'gemini';
  return 'demo';
}

export async function analyzeTrend(trend) {
  if (activeAiMode() !== 'gemini') {
    return demoAnalysis(trend);
  }

  const prompt = `
You are a Japanese short-form content strategist.
Analyze this trend for an Instagram Reels account focused on practical AI tools.

Return ONLY valid JSON with this exact shape:
{
  "virality_score": 0,
  "audience": "",
  "angle": "",
  "trend_summary": "",
  "why_now": "",
  "hooks": ["", "", "", "", ""],
  "risks": ["", "", ""],
  "recommended_format": ""
}

Rules:
- Write in natural Japanese.
- Make hooks specific, save-worthy, and not clickbait.
- Favor concrete workflows, screen recordings, and creator/business use cases.
- Do not invent facts beyond the trend payload.

Trend payload:
${JSON.stringify(trendPayload(trend), null, 2)}
`;

  const json = await callGeminiJson(prompt, 0.55);
  return {
    ...json,
    provider: 'gemini',
    model: env.geminiModel,
    raw: json
  };
}

export async function generateContentPackage(trend, analysis, platform = 'instagram_reels') {
  if (activeAiMode() !== 'gemini') {
    return demoPackage(trend, analysis, platform);
  }

  const prompt = `
You are a Japanese producer for short-form educational social content.
Create one complete content package from the trend and analysis.

Return ONLY valid JSON with this exact shape:
{
  "platform": "${platform}",
  "title": "",
  "hook": "",
  "caption": "",
  "hashtags": ["", "", "", "", ""],
  "narration_text": "",
  "subtitle_text": "",
  "carousel_slides": [
    { "title": "", "body": "" }
  ],
  "broll_shots": ["", "", "", ""],
  "cta": "",
  "production_notes": ""
}

Rules:
- Write in Japanese except hashtag text.
- The reel should be 25 to 40 seconds.
- narration_text should be ready for voiceover.
- subtitle_text should be pasteable as short caption lines.
- carousel_slides should have 5 to 7 slides.
- Keep claims cautious and practical.

Trend:
${JSON.stringify(trendPayload(trend), null, 2)}

Analysis:
${JSON.stringify(analysis, null, 2)}
`;

  const json = await callGeminiJson(prompt, 0.65);
  return {
    ...json,
    platform,
    raw: json
  };
}
