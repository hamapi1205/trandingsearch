# Trendbridge AI MVP

Reddit trend intake + Gemini analysis + Instagram Reels content package generator.

This rebuild is intentionally small:

- No npm dependencies are required for local testing.
- If Supabase is not configured, the app stores data in `data/db.json`.
- If Gemini is not configured, the app runs in deterministic demo mode.
- When `AI_PROVIDER=gemini` and `GEMINI_API_KEY` are set, the same buttons use Gemini.

## Quick Start

```powershell
cd C:\Users\hamap\OneDrive\Desktop\trendbridge-ai-mvp
npm run dev
```

This local workspace already includes `.env.local` with `PORT=3001` because port `3000` was busy.
If you move the project elsewhere, copy `.env.example` to `.env.local`.

Open:

```text
http://localhost:3001
```

Click `Run demo flow` first. It seeds demo trends, analyzes the top item, and creates one package.

## Use Gemini

1. Open Google AI Studio.
2. Create an API key.
3. Put it in `.env.local`.

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.0-flash
```

Do not paste the API key into chat.

Restart the server after editing `.env.local`.

## Use Supabase

The app works without Supabase, but Supabase is better once you want persistence across machines.

1. Create a Supabase project.
2. Open SQL Editor.
3. Run `supabase/migrations/0001_init.sql`.
4. Run `supabase/seed.sql`.
5. Copy Project URL and service role key into `.env.local`.

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

Restart the server. The status pill should show `Storage: supabase`.

## Reddit Import

Edit `.env.local`:

```env
REDDIT_SUBREDDITS=ChatGPT:ai-tools,LocalLLaMA:ai-tools,SideProject:ai-tools,ProductivityApps:ai-tools
REDDIT_MIN_UPVOTES=80
AUTO_ANALYZE_LIMIT=3
```

Then click `Import Reddit`.

The import filters out NSFW, pinned, stickied, and low-upvote posts. It also analyzes the top imported posts up to `AUTO_ANALYZE_LIMIT`.

## API

```text
GET  /api/health
GET  /api/trends
GET  /api/analyses?trend_id=...
GET  /api/packages
POST /api/seed
POST /api/demo-run
POST /api/import-reddit
POST /api/analyze
POST /api/package
POST /api/cron/reddit
```

`/api/cron/reddit` accepts `Authorization: Bearer <CRON_SECRET>` or `?secret=<CRON_SECRET>` when `CRON_SECRET` is set.

## What To Do This Week

1. Run demo flow locally.
2. Add Gemini key and run analysis once.
3. Optional: add Supabase.
4. Generate 10 packages for Instagram Reels.
5. Make the first 10 posts manually, then automate the slowest step.
