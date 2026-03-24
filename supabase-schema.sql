-- Flowmodoro: Supabase schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New query)

-- 1. Sessions table
create table if not exists public.sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  start_time bigint not null,
  end_time bigint not null,
  duration integer not null,
  break_duration integer not null,
  break_taken boolean not null default false,
  note text,
  energy_rating integer,
  date text not null,
  created_at timestamptz not null default now()
);

-- Index for fetching a user's sessions
create index if not exists idx_sessions_user_id on public.sessions(user_id);
create index if not exists idx_sessions_date on public.sessions(user_id, date);

-- 2. Preferences table
create table if not exists public.preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- 3. Row Level Security (RLS)
-- Users can only read/write their own data

alter table public.sessions enable row level security;
alter table public.preferences enable row level security;

-- Sessions policies
create policy "Users can read own sessions"
  on public.sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own sessions"
  on public.sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own sessions"
  on public.sessions for update
  using (auth.uid() = user_id);

-- Preferences policies
create policy "Users can read own preferences"
  on public.preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert own preferences"
  on public.preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own preferences"
  on public.preferences for update
  using (auth.uid() = user_id);
