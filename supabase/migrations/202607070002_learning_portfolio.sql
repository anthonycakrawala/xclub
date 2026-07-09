alter table public.profiles
  add column if not exists portfolio_headline text,
  add column if not exists portfolio_bio text,
  add column if not exists portfolio_skills text[] not null default '{}',
  add column if not exists portfolio_goal text;

create table if not exists public.learning_modules (
  id uuid primary key default gen_random_uuid(),
  pathway_id text not null references public.pathways(id) on delete cascade,
  title text not null,
  description text not null,
  module_order integer not null default 1,
  duration_minutes integer not null default 15 check (duration_minutes > 0),
  video_url text,
  trainer_notes text not null default '',
  challenge_prompt text not null default '',
  published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.module_progress (
  module_id uuid not null references public.learning_modules(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (module_id, student_id)
);

alter table public.learning_modules enable row level security;
alter table public.module_progress enable row level security;

create policy "Modules are visible by pathway" on public.learning_modules
  for select to authenticated using (
    (published and public.can_access_pathway(pathway_id))
    or public.current_role() in ('admin', 'counselor')
    or (public.current_role() = 'coach' and public.has_pathway(pathway_id))
  );

create policy "Coaches create modules" on public.learning_modules
  for insert to authenticated with check (
    created_by = auth.uid()
    and (public.current_role() = 'admin' or (public.current_role() = 'coach' and public.has_pathway(pathway_id)))
  );

create policy "Module creators update modules" on public.learning_modules
  for update to authenticated using (
    public.current_role() = 'admin' or (created_by = auth.uid() and public.has_pathway(pathway_id))
  ) with check (
    public.current_role() = 'admin' or (created_by = auth.uid() and public.has_pathway(pathway_id))
  );

create policy "Module creators delete modules" on public.learning_modules
  for delete to authenticated using (
    public.current_role() = 'admin' or (created_by = auth.uid() and public.has_pathway(pathway_id))
  );

create policy "Progress is visible by role" on public.module_progress
  for select to authenticated using (
    student_id = auth.uid()
    or public.current_role() in ('admin', 'counselor')
    or public.is_parent_of(student_id)
    or (
      public.current_role() = 'coach'
      and exists (
        select 1 from public.learning_modules
        where id = module_id and public.has_pathway(pathway_id)
      )
    )
  );

create policy "Students create progress" on public.module_progress
  for insert to authenticated with check (
    student_id = auth.uid()
    and public.current_role() = 'student'
    and exists (
      select 1 from public.learning_modules
      where id = module_id and published and public.has_pathway(pathway_id)
    )
  );

create policy "Students update progress" on public.module_progress
  for update to authenticated using (student_id = auth.uid())
  with check (student_id = auth.uid());

create or replace function public.save_portfolio_profile(
  p_headline text,
  p_bio text,
  p_skills text[],
  p_goal text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_role() <> 'student' then
    raise exception 'Only students can edit a portfolio profile';
  end if;

  update public.profiles set
    portfolio_headline = nullif(trim(p_headline), ''),
    portfolio_bio = nullif(trim(p_bio), ''),
    portfolio_skills = coalesce(p_skills, '{}'),
    portfolio_goal = nullif(trim(p_goal), ''),
    updated_at = now()
  where id = auth.uid();
end;
$$;

revoke all on function public.save_portfolio_profile(text, text, text[], text) from public;
grant execute on function public.save_portfolio_profile(text, text, text[], text) to authenticated;
