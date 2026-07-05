insert into public.trend_items (
  source,
  source_id,
  title,
  summary,
  url,
  category,
  author,
  score,
  comments,
  raw
) values
(
  'seed',
  'ai-browser-agents',
  'Browser AI agents are moving from demos into daily workflows',
  'Users are sharing examples of AI agents opening tabs, comparing products, and completing repetitive web tasks.',
  'https://example.com/trends/browser-ai-agents',
  'ai-tools',
  'seed',
  920,
  186,
  '{"seed": true}'::jsonb
),
(
  'seed',
  'voice-cloning-disclosure',
  'Creators are adding disclosure labels to AI voice workflows',
  'Short-form creators are experimenting with AI narration while keeping a human edit pass and clearer labels.',
  'https://example.com/trends/ai-voice-disclosure',
  'ai-tools',
  'seed',
  640,
  97,
  '{"seed": true}'::jsonb
),
(
  'seed',
  'spreadsheet-ai-automation',
  'Spreadsheet automation tools are becoming small business copilots',
  'Founders are using AI to clean CSVs, draft reports, and generate charts without building internal dashboards.',
  'https://example.com/trends/spreadsheet-ai-automation',
  'ai-tools',
  'seed',
  580,
  74,
  '{"seed": true}'::jsonb
)
on conflict (url) do update set
  title = excluded.title,
  summary = excluded.summary,
  category = excluded.category,
  score = excluded.score,
  comments = excluded.comments,
  raw = excluded.raw;
