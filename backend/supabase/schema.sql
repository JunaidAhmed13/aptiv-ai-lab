-- Aptiv backend schema (Supabase / Postgres).
-- Only the Python backend talks to these tables, with the service-role key.
-- RLS is on with no policies, so the public anon key can read or write nothing.
-- CV files are never stored; only extracted results.

create table if not exists public.jobs (
  id            uuid primary key,
  user_id       text not null,                -- Clerk user id
  label         text not null,
  jd_file_name  text,
  cv_count      int  not null default 0,
  status        text not null check (status in ('queued','running','done','failed','cancelled')),
  blind_mode    boolean not null default true,
  model         text,
  rubric        jsonb,
  summary       jsonb,                          -- {ranked, failed, qualified, top_score}
  errors        jsonb not null default '[]'::jsonb,
  error         text,
  created_at    timestamptz not null default now(),
  started_at    timestamptz,
  finished_at   timestamptz,
  duration_s    real
);
create index if not exists jobs_user_created_idx on public.jobs (user_id, created_at desc);

create table if not exists public.candidates (
  id                 bigint generated always as identity primary key,
  job_id             uuid not null references public.jobs(id) on delete cascade,
  user_id            text not null,
  rank               int,
  source_file        text,
  full_name          text,
  email              text,
  phone              text,
  overall_fit_score  real,
  recommendation     text,
  semantic_match     real,
  data               jsonb not null,           -- full candidate result
  created_at         timestamptz not null default now()
);
create index if not exists candidates_job_idx on public.candidates (job_id, rank);

create table if not exists public.job_events (
  id       bigint generated always as identity primary key,
  job_id   uuid not null references public.jobs(id) on delete cascade,
  seq      int not null,
  type     text not null,
  t        real,
  agent    text,
  event    text,
  message  text,
  data     jsonb not null default '{}'::jsonb
);
create index if not exists job_events_job_idx on public.job_events (job_id, seq);

alter table public.jobs       enable row level security;
alter table public.candidates enable row level security;
alter table public.job_events enable row level security;

-- Where the laptop backend can currently be reached (Cloudflare tunnel URL).
-- Written by scripts/publish_url.py, read by the deployed website.
create table if not exists public.runtime_config (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.runtime_config enable row level security;
create policy "public can read backend_url" on public.runtime_config
  for select to anon using (key = 'backend_url');
