create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'student', 'coach', 'counselor', 'parent')),
  name text not null,
  email text not null unique,
  class_name text,
  school text,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.pathways (
  id text primary key,
  name text not null,
  short_name text not null,
  accent text not null default 'cyan',
  curriculum text not null default '',
  output text not null default '',
  majors text not null default ''
);

create table public.profile_pathways (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  pathway_id text not null references public.pathways(id) on delete cascade,
  primary key (profile_id, pathway_id)
);

create table public.parent_students (
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (parent_id, student_id),
  check (parent_id <> student_id)
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  pathway_id text not null references public.pathways(id) on delete cascade,
  title text not null,
  description text not null,
  due_date date not null,
  max_score integer not null default 100 check (max_score > 0),
  attachment_name text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  status text not null default 'submitted' check (status in ('submitted', 'needs_revision', 'graded')),
  note text not null default '',
  link text,
  file_path text,
  file_name text,
  file_size bigint,
  feedback text,
  score numeric,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  unique (assignment_id, student_id)
);

create table public.counselor_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  text text not null,
  created_at timestamptz not null default now()
);

create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.has_pathway(target_pathway text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profile_pathways
    where profile_id = auth.uid() and pathway_id = target_pathway
  )
$$;

create or replace function public.is_parent_of(target_student uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.parent_students
    where parent_id = auth.uid() and student_id = target_student
  )
$$;

create or replace function public.can_access_profile(target_profile uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    target_profile = auth.uid()
    or public.current_role() in ('admin', 'counselor')
    or (public.current_role() = 'parent' and public.is_parent_of(target_profile))
    or (
      public.current_role() = 'coach'
      and exists (
        select 1
        from public.profile_pathways target_membership
        join public.profile_pathways coach_membership
          on coach_membership.pathway_id = target_membership.pathway_id
        where target_membership.profile_id = target_profile
          and coach_membership.profile_id = auth.uid()
      )
    )
$$;

create or replace function public.can_access_pathway(target_pathway text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.current_role() in ('admin', 'counselor')
    or (public.current_role() in ('student', 'coach') and public.has_pathway(target_pathway))
    or (
      public.current_role() = 'parent'
      and exists (
        select 1
        from public.parent_students links
        join public.profile_pathways memberships on memberships.profile_id = links.student_id
        where links.parent_id = auth.uid() and memberships.pathway_id = target_pathway
      )
    )
$$;

create or replace function public.can_access_submission(target_student uuid, target_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.current_role() in ('admin', 'counselor')
    or (public.current_role() = 'student' and target_student = auth.uid())
    or (public.current_role() = 'parent' and public.is_parent_of(target_student))
    or (
      public.current_role() = 'coach'
      and exists (
        select 1 from public.assignments
        where id = target_assignment and public.has_pathway(pathway_id)
      )
    )
$$;

create or replace function public.can_access_file(target_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.submissions
    where file_path = target_path
      and public.can_access_submission(student_id, assignment_id)
  )
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data ->> 'role', 'student');
begin
  if requested_role not in ('admin', 'student', 'coach', 'counselor', 'parent') then
    requested_role := 'student';
  end if;

  insert into public.profiles (id, role, name, email, class_name, school, title)
  values (
    new.id,
    requested_role,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    nullif(new.raw_user_meta_data ->> 'class_name', ''),
    nullif(new.raw_user_meta_data ->> 'school', ''),
    nullif(new.raw_user_meta_data ->> 'title', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.submit_work(
  p_assignment_id uuid,
  p_note text,
  p_link text default null,
  p_file_path text default null,
  p_file_name text default null,
  p_file_size bigint default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  assignment_pathway text;
begin
  if public.current_role() <> 'student' then
    raise exception 'Only students can submit work';
  end if;

  select pathway_id into assignment_pathway from public.assignments where id = p_assignment_id;
  if assignment_pathway is null or not public.has_pathway(assignment_pathway) then
    raise exception 'Assignment is not available to this student';
  end if;

  insert into public.submissions (
    assignment_id, student_id, note, link, file_path, file_name, file_size, status, submitted_at
  ) values (
    p_assignment_id, auth.uid(), p_note, p_link, p_file_path, p_file_name, p_file_size, 'submitted', now()
  )
  on conflict (assignment_id, student_id) do update set
    note = excluded.note,
    link = excluded.link,
    file_path = coalesce(excluded.file_path, submissions.file_path),
    file_name = coalesce(excluded.file_name, submissions.file_name),
    file_size = coalesce(excluded.file_size, submissions.file_size),
    status = 'submitted',
    submitted_at = now(),
    feedback = null,
    score = null,
    reviewed_by = null,
    reviewed_at = null;
end;
$$;

create or replace function public.review_work(
  p_assignment_id uuid,
  p_student_id uuid,
  p_feedback text,
  p_score numeric,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  assignment_pathway text;
begin
  if p_status not in ('graded', 'needs_revision') then
    raise exception 'Invalid review status';
  end if;

  select pathway_id into assignment_pathway from public.assignments where id = p_assignment_id;
  if public.current_role() <> 'admin'
    and (public.current_role() <> 'coach' or not public.has_pathway(assignment_pathway)) then
    raise exception 'Not allowed to review this submission';
  end if;

  update public.submissions set
    feedback = p_feedback,
    score = case when p_status = 'graded' then p_score else null end,
    status = p_status,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where assignment_id = p_assignment_id and student_id = p_student_id;

  if not found then raise exception 'Submission not found'; end if;
end;
$$;

alter table public.profiles enable row level security;
alter table public.pathways enable row level security;
alter table public.profile_pathways enable row level security;
alter table public.parent_students enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.counselor_notes enable row level security;

create policy "Profiles are visible by role" on public.profiles
  for select to authenticated using (public.can_access_profile(id));
create policy "Admins manage profiles" on public.profiles
  for all to authenticated using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

create policy "Authenticated users read pathways" on public.pathways
  for select to authenticated using (true);
create policy "Admins manage pathways" on public.pathways
  for all to authenticated using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

create policy "Memberships are visible by role" on public.profile_pathways
  for select to authenticated using (
    public.current_role() in ('admin', 'counselor')
    or profile_id = auth.uid()
    or public.is_parent_of(profile_id)
    or (public.current_role() = 'coach' and public.has_pathway(pathway_id))
  );
create policy "Admins manage memberships" on public.profile_pathways
  for all to authenticated using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

create policy "Family links are visible by role" on public.parent_students
  for select to authenticated using (
    public.current_role() in ('admin', 'counselor')
    or parent_id = auth.uid()
    or student_id = auth.uid()
  );
create policy "Admins manage family links" on public.parent_students
  for all to authenticated using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

create policy "Assignments are visible by role" on public.assignments
  for select to authenticated using (public.can_access_pathway(pathway_id));
create policy "Coaches create assignments" on public.assignments
  for insert to authenticated with check (
    created_by = auth.uid()
    and (public.current_role() = 'admin' or (public.current_role() = 'coach' and public.has_pathway(pathway_id)))
  );
create policy "Creators update assignments" on public.assignments
  for update to authenticated using (
    public.current_role() = 'admin' or (created_by = auth.uid() and public.has_pathway(pathway_id))
  ) with check (
    public.current_role() = 'admin' or (created_by = auth.uid() and public.has_pathway(pathway_id))
  );
create policy "Creators delete assignments" on public.assignments
  for delete to authenticated using (
    public.current_role() = 'admin' or (created_by = auth.uid() and public.has_pathway(pathway_id))
  );

create policy "Submissions are visible by role" on public.submissions
  for select to authenticated using (public.can_access_submission(student_id, assignment_id));

create policy "Counselors read notes" on public.counselor_notes
  for select to authenticated using (public.current_role() in ('admin', 'counselor'));
create policy "Counselors create notes" on public.counselor_notes
  for insert to authenticated with check (
    public.current_role() in ('admin', 'counselor') and created_by = auth.uid()
  );
create policy "Authors manage notes" on public.counselor_notes
  for update to authenticated using (public.current_role() = 'admin' or created_by = auth.uid())
  with check (public.current_role() = 'admin' or created_by = auth.uid());
create policy "Authors delete notes" on public.counselor_notes
  for delete to authenticated using (public.current_role() = 'admin' or created_by = auth.uid());

revoke all on function public.submit_work(uuid, text, text, text, text, bigint) from public;
grant execute on function public.submit_work(uuid, text, text, text, text, bigint) to authenticated;
revoke all on function public.review_work(uuid, uuid, text, numeric, text) from public;
grant execute on function public.review_work(uuid, uuid, text, numeric, text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values ('submissions', 'submissions', false, 10485760)
on conflict (id) do nothing;

create policy "Students upload their files" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'submissions'
    and public.current_role() = 'student'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "Authorized roles read submission files" on storage.objects
  for select to authenticated using (
    bucket_id = 'submissions' and public.can_access_file(name)
  );

insert into public.pathways (id, name, short_name, accent, curriculum, output, majors) values
  ('research', 'Youth Research Club', 'Riset', 'violet', 'Metode riset, critical thinking, teknik penulisan ilmiah, dan bimbingan kompetisi.', 'Proposal penelitian dan draf karya tulis ilmiah digital.', 'Riset, akademik, sains dasar, ilmu sosial.'),
  ('entrepreneur', 'Entrepreneur Club', 'Bisnis', 'pink', 'Business Model Canvas, branding, pemasaran, dan dasar startup.', 'Dokumen business plan dan pitch deck.', 'Bisnis, manajemen, ekonomi, industri kreatif.'),
  ('media', 'Media & Content Creator Club', 'Media', 'coral', 'Jurnalistik, copywriting, komunikasi publik, digital storytelling.', 'Artikel, podcast, video konten, dan digital campaign.', 'Komunikasi, jurnalistik, media penyiaran digital.'),
  ('technology', 'Technology & AI Club', 'Teknologi', 'cyan', 'Literasi AI, dasar pemrograman, data analytics, tren teknologi.', 'Aplikasi mini dan visualisasi dashboard sederhana.', 'Informatika, sistem informasi, computer science.'),
  ('sustainability', 'Sustainability Club', 'Lingkungan', 'green', 'Konservasi lingkungan, ESG, target SDGs, circular economy.', 'Cetak biru program ramah lingkungan sekolah.', 'Ilmu lingkungan, teknik lingkungan, tata kota.'),
  ('trade', 'Trade & Economics Club', 'Perdagangan', 'blue', 'Perdagangan internasional, logistik, supply chain, ekonomi global.', 'Simulasi perdagangan ekspor dan business case study.', 'Perdagangan internasional, logistik, ekonomi makro.')
on conflict (id) do update set
  name = excluded.name,
  short_name = excluded.short_name,
  accent = excluded.accent,
  curriculum = excluded.curriculum,
  output = excluded.output,
  majors = excluded.majors;
