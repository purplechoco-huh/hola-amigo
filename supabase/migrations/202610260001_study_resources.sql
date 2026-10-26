-- Study Resources: catalog, moderated uploads, storage policy, and admin RLS.
-- Apply through the Supabase SQL editor or Supabase CLI after reviewing.

create extension if not exists pgcrypto;

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  live boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.study_terms (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  year_code text not null check (year_code in ('SY', 'TY', 'Final Year')),
  semester smallint not null check (semester in (1, 2)),
  created_at timestamptz not null default now(),
  unique (department_id, year_code, semester)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  abbreviation text not null,
  year_code text not null check (year_code in ('first_year', 'SY', 'TY', 'Final Year')),
  branch_tag text,
  department_id uuid references public.departments(id) on delete restrict,
  term_id uuid references public.study_terms(id) on delete set null,
  semester smallint check (semester in (1, 2)),
  practical boolean not null default false,
  elective_group text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check (
    (year_code = 'first_year' and term_id is null and semester is null)
    or (year_code <> 'first_year' and term_id is not null and semester is not null)
  )
);

create index if not exists subjects_year_term_sort_idx
  on public.subjects (year_code, term_id, sort_order);
create index if not exists subjects_name_search_idx
  on public.subjects using gin (to_tsvector('simple', name || ' ' || abbreviation));

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  resource_type text not null check (resource_type in ('question_paper', 'notes')),
  exam_category text check (exam_category in ('UT1', 'SA')),
  title text not null check (char_length(title) between 1 and 180),
  academic_year text,
  unit text,
  file_path text not null unique,
  file_name text not null,
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes between 1 and 20971520),
  download_count integer not null default 0 check (download_count >= 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (resource_type = 'question_paper' and exam_category is not null and academic_year is not null)
    or (resource_type = 'notes' and exam_category is null)
  )
);

create index if not exists resources_subject_type_idx
  on public.resources (subject_id, resource_type, exam_category, academic_year desc);
create index if not exists resources_title_search_idx
  on public.resources using gin (to_tsvector('simple', title));

create table if not exists public.student_submissions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  title text not null check (char_length(title) between 1 and 180),
  academic_year text not null check (academic_year ~ '^[0-9]{4}-[0-9]{2}$'),
  exam_category text not null check (exam_category in ('UT1', 'SA')),
  submitter_name text check (submitter_name is null or char_length(submitter_name) <= 120),
  submitter_email text check (submitter_email is null or char_length(submitter_email) <= 254),
  file_path text not null unique,
  file_name text not null,
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes between 1 and 20971520),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  resource_id uuid references public.resources(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists student_submissions_status_created_idx
  on public.student_submissions (status, created_at desc);

-- Admin emails are managed in this table for direct Supabase RLS access.
-- The API additionally enforces the server-only ADMIN_EMAILS allowlist.
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_study_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.admin_users a
    where a.active
      and lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_study_admin() from public, anon;
grant execute on function public.is_study_admin() to authenticated, service_role;

create or replace function public.increment_resource_download(resource_uuid uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  update public.resources
  set download_count = download_count + 1
  where id = resource_uuid and is_published = true
  returning download_count into updated_count;

  if updated_count is null then
    raise exception 'Published resource not found';
  end if;

  return updated_count;
end;
$$;

revoke all on function public.increment_resource_download(uuid) from public, anon, authenticated;
grant execute on function public.increment_resource_download(uuid) to service_role;

create or replace function public.review_study_submission(
  submission_uuid uuid,
  decision text,
  note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  item public.student_submissions%rowtype;
  new_resource_id uuid;
begin
  if decision not in ('approve', 'reject') then
    raise exception 'Invalid review decision';
  end if;

  select * into item
  from public.student_submissions
  where id = submission_uuid
  for update;

  if not found or item.status <> 'pending' then
    raise exception 'Pending submission not found';
  end if;

  if decision = 'approve' then
    insert into public.resources (
      subject_id, resource_type, exam_category, title, academic_year,
      file_path, file_name, content_type, size_bytes, is_published
    ) values (
      item.subject_id, 'question_paper', item.exam_category, item.title,
      item.academic_year, item.file_path, item.file_name, item.content_type,
      item.size_bytes, true
    )
    returning id into new_resource_id;

    update public.student_submissions
    set status = 'approved', review_note = note, reviewed_at = now(), resource_id = new_resource_id
    where id = submission_uuid;
    return new_resource_id;
  end if;

  update public.student_submissions
  set status = 'rejected', review_note = note, reviewed_at = now()
  where id = submission_uuid;

  return null;
end;
$$;

revoke all on function public.review_study_submission(uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_study_submission(uuid, text, text) to service_role;

alter table public.departments enable row level security;
alter table public.study_terms enable row level security;
alter table public.subjects enable row level security;
alter table public.resources enable row level security;
alter table public.student_submissions enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Public can read departments" on public.departments;
create policy "Public can read departments"
  on public.departments for select to anon, authenticated using (true);
drop policy if exists "Admins manage departments" on public.departments;
create policy "Admins manage departments"
  on public.departments for all to authenticated
  using (public.is_study_admin()) with check (public.is_study_admin());

drop policy if exists "Public can read study terms" on public.study_terms;
create policy "Public can read study terms"
  on public.study_terms for select to anon, authenticated using (true);
drop policy if exists "Admins manage study terms" on public.study_terms;
create policy "Admins manage study terms"
  on public.study_terms for all to authenticated
  using (public.is_study_admin()) with check (public.is_study_admin());

drop policy if exists "Public can read subjects" on public.subjects;
create policy "Public can read subjects"
  on public.subjects for select to anon, authenticated using (true);
drop policy if exists "Admins manage subjects" on public.subjects;
create policy "Admins manage subjects"
  on public.subjects for all to authenticated
  using (public.is_study_admin()) with check (public.is_study_admin());

drop policy if exists "Public can read published resources" on public.resources;
create policy "Public can read published resources"
  on public.resources for select to anon, authenticated using (is_published = true);
drop policy if exists "Admins manage resources" on public.resources;
create policy "Admins manage resources"
  on public.resources for all to authenticated
  using (public.is_study_admin()) with check (public.is_study_admin());

drop policy if exists "Admins manage submissions" on public.student_submissions;
create policy "Admins manage submissions"
  on public.student_submissions for all to authenticated
  using (public.is_study_admin()) with check (public.is_study_admin());

drop policy if exists "Admins manage admin users" on public.admin_users;
create policy "Admins manage admin users"
  on public.admin_users for all to authenticated
  using (public.is_study_admin()) with check (public.is_study_admin());

grant select on public.departments, public.study_terms, public.subjects, public.resources to anon, authenticated;
grant select, insert, update, delete on public.departments, public.study_terms, public.subjects, public.resources,
  public.student_submissions, public.admin_users to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('study-files', 'study-files', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admin users access study files" on storage.objects;
create policy "Admin users access study files"
  on storage.objects for all to authenticated
  using (bucket_id = 'study-files' and public.is_study_admin())
  with check (bucket_id = 'study-files' and public.is_study_admin());

-- The server creates one-use signed upload URLs for this folder only.
drop policy if exists "Students can upload submissions" on storage.objects;
create policy "Students can upload submissions"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'study-files'
    and (storage.foldername(name))[1] = 'submissions'
  );
