-- Admin access: run in Supabase SQL Editor after 001_init.sql

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_self_select" on public.admin_users;
create policy "admin_users_self_select"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "admin_select_leads" on public.leads;
create policy "admin_select_leads"
  on public.leads for select to authenticated
  using (public.is_admin());

drop policy if exists "admin_delete_leads" on public.leads;
create policy "admin_delete_leads"
  on public.leads for delete to authenticated
  using (public.is_admin());

drop policy if exists "admin_select_quiz_sessions" on public.quiz_sessions;
create policy "admin_select_quiz_sessions"
  on public.quiz_sessions for select to authenticated
  using (public.is_admin());

drop policy if exists "admin_delete_quiz_sessions" on public.quiz_sessions;
create policy "admin_delete_quiz_sessions"
  on public.quiz_sessions for delete to authenticated
  using (public.is_admin());

drop policy if exists "admin_select_quiz_answers" on public.quiz_answers;
create policy "admin_select_quiz_answers"
  on public.quiz_answers for select to authenticated
  using (public.is_admin());

drop policy if exists "admin_delete_quiz_answers" on public.quiz_answers;
create policy "admin_delete_quiz_answers"
  on public.quiz_answers for delete to authenticated
  using (public.is_admin());