create extension if not exists pgcrypto;

create table if not exists public.trend_items (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  source_id text not null,
  title text not null,
  summary text not null default '',
  url text not null unique,
  category text not null default 'general',
  author text not null default '',
  score integer not null default 0,
  comments integer not null default 0,
  raw jsonb not null default '{}'::jsonb,
  collected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, source_id)
);

create table if not exists public.trend_analyses (
  id uuid primary key default gen_random_uuid(),
  trend_id uuid not null references public.trend_items(id) on delete cascade,
  provider text not null default 'demo',
  model text not null default 'demo',
  virality_score integer not null default 0,
  audience text not null default '',
  angle text not null default '',
  trend_summary text not null default '',
  why_now text not null default '',
  hooks jsonb not null default '[]'::jsonb,
  risks jsonb not null default '[]'::jsonb,
  recommended_format text not null default '',
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.content_packages (
  id uuid primary key default gen_random_uuid(),
  trend_id uuid not null references public.trend_items(id) on delete cascade,
  analysis_id uuid references public.trend_analyses(id) on delete set null,
  platform text not null default 'instagram_reels',
  title text not null default '',
  hook text not null default '',
  caption text not null default '',
  hashtags jsonb not null default '[]'::jsonb,
  narration_text text not null default '',
  subtitle_text text not null default '',
  carousel_slides jsonb not null default '[]'::jsonb,
  broll_shots jsonb not null default '[]'::jsonb,
  cta text not null default '',
  production_notes text not null default '',
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.performance_snapshots (
  id uuid primary key default gen_random_uuid(),
  package_id uuid references public.content_packages(id) on delete cascade,
  platform text not null,
  post_url text not null default '',
  views integer not null default 0,
  likes integer not null default 0,
  saves integer not null default 0,
  shares integer not null default 0,
  follows integer not null default 0,
  captured_at timestamptz not null default now(),
  raw jsonb not null default '{}'::jsonb
);

create index if not exists trend_items_score_idx on public.trend_items(score desc);
create index if not exists trend_items_created_idx on public.trend_items(created_at desc);
create index if not exists trend_analyses_trend_idx on public.trend_analyses(trend_id, created_at desc);
create index if not exists content_packages_trend_idx on public.content_packages(trend_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trend_items_set_updated_at on public.trend_items;
create trigger trend_items_set_updated_at
before update on public.trend_items
for each row execute function public.set_updated_at();
