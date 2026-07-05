export const demoTrends = [
  {
    source: 'seed',
    source_id: 'ai-browser-agents',
    title: 'Browser AI agents are moving from demos into daily workflows',
    summary:
      'Users are sharing examples of AI agents opening tabs, comparing products, and completing repetitive web tasks.',
    url: 'https://example.com/trends/browser-ai-agents',
    category: 'ai-tools',
    author: 'seed',
    score: 920,
    comments: 186,
    raw: { seed: true }
  },
  {
    source: 'seed',
    source_id: 'voice-cloning-disclosure',
    title: 'Creators are adding disclosure labels to AI voice workflows',
    summary:
      'Short-form creators are experimenting with AI narration while keeping a human edit pass and clearer labels.',
    url: 'https://example.com/trends/ai-voice-disclosure',
    category: 'ai-tools',
    author: 'seed',
    score: 640,
    comments: 97,
    raw: { seed: true }
  },
  {
    source: 'seed',
    source_id: 'spreadsheet-ai-automation',
    title: 'Spreadsheet automation tools are becoming small business copilots',
    summary:
      'Founders are using AI to clean CSVs, draft reports, and generate charts without building internal dashboards.',
    url: 'https://example.com/trends/spreadsheet-ai-automation',
    category: 'ai-tools',
    author: 'seed',
    score: 580,
    comments: 74,
    raw: { seed: true }
  }
];

function boundedScore(trend) {
  const base = 58 + Math.min(30, Math.floor(Number(trend.score || 0) / 45));
  const commentLift = Math.min(8, Math.floor(Number(trend.comments || 0) / 35));
  return Math.min(96, base + commentLift);
}

export function demoAnalysis(trend) {
  const score = boundedScore(trend);
  return {
    provider: 'demo',
    model: 'rule-based-demo',
    virality_score: score,
    audience: 'Japanese creators and small business operators who want practical AI workflows.',
    angle:
      'Turn the trend into a saved tutorial: show the before state, the AI workflow, and the exact result.',
    trend_summary: trend.summary || trend.title,
    why_now:
      'People are actively looking for AI workflows that save time without requiring engineering knowledge.',
    hooks: [
      `Most people are missing this AI workflow: ${trend.title}`,
      'I tested this so you do not waste an afternoon.',
      'Save this before you need it next week.',
      'This is the boring AI use case that actually saves money.',
      'Three clicks changed how I handle this task.'
    ],
    risks: [
      'Avoid promising fully automated results.',
      'Show a real screen recording or concrete output.',
      'Mention manual review when quality matters.'
    ],
    recommended_format: 'Instagram Reel with a short carousel version for saves.',
    raw: { demo: true }
  };
}

export function demoPackage(trend, analysis, platform = 'instagram_reels') {
  const hook = analysis.hooks?.[0] || `Save this AI workflow: ${trend.title}`;
  return {
    platform,
    title: trend.title,
    hook,
    caption:
      `${hook}\n\nWhat to try:\n1. Start with one repetitive task.\n2. Record the before and after.\n3. Keep a human review step.\n\nSave this for your next workflow audit.`,
    hashtags: ['AItools', 'Productivity', 'CreatorWorkflow', 'Automation', 'InstagramReels'],
    narration_text:
      `Here is the AI workflow worth saving. The trend is simple: ${trend.summary || trend.title}. The practical move is to show the exact before and after, then explain where a human check still matters.`,
    subtitle_text:
      `AI workflow worth saving\nBefore: manual busywork\nAfter: assisted draft\nDo not skip human review\nSave this for later`,
    carousel_slides: [
      { title: 'The trend', body: trend.title },
      { title: 'Why it matters', body: analysis.why_now },
      { title: 'How to show it', body: analysis.angle },
      { title: 'What to avoid', body: analysis.risks?.[0] || 'Do not overpromise.' },
      { title: 'CTA', body: 'Save this and test it on one task today.' }
    ],
    broll_shots: [
      'Screen recording of the tool or workflow.',
      'Before and after comparison.',
      'Close-up of the final output.',
      'End card with save/share CTA.'
    ],
    cta: 'Save this for your next AI workflow test.',
    production_notes:
      'Keep the edit under 35 seconds. Use large captions and one clear screen recording.',
    raw: { demo: true }
  };
}
