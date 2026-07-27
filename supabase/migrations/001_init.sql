-- JoyRally minimal schema + RLS
-- Run in Supabase Dashboard -> SQL -> New query

create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text default 'web',
  created_at timestamptz default now()
);

create table if not exists public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  anonymous_id text,
  result_key text,
  created_at timestamptz default now()
);

create table if not exists public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.quiz_sessions(id) on delete cascade,
  question_key text not null,
  answer text not null,
  created_at timestamptz default now()
);

create index if not exists quiz_answers_session_id_idx on public.quiz_answers(session_id);
create index if not exists leads_email_idx on public.leads(email);

alter table public.leads enable row level security;
alter table public.quiz_sessions enable row level security;
alter table public.quiz_answers enable row level security;

drop policy if exists "anon_insert_leads" on public.leads;
create policy "anon_insert_leads"
  on public.leads
  for insert
  to anon, authenticated
  with check (
    email is not null
    and char_length(trim(email)) >= 3
    and char_length(email) <= 320
  );

drop policy if exists "anon_insert_quiz_sessions" on public.quiz_sessions;
create policy "anon_insert_quiz_sessions"
  on public.quiz_sessions
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "anon_insert_quiz_answers" on public.quiz_answers;
create policy "anon_insert_quiz_answers"
  on public.quiz_answers
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "anon_select_quiz_sessions" on public.quiz_sessions;
create policy "anon_select_quiz_sessions"
  on public.quiz_sessions
  for select
  to anon, authenticated
  using (true);

drop policy if exists "anon_select_quiz_answers" on public.quiz_answers;
create policy "anon_select_quiz_answers"
  on public.quiz_answers
  for select
  to anon, authenticated
  using (true);