-- 202610260001_study_resources_schema.sql
-- Production schema for Study Resources: departments, years, subjects, files, submissions
-- Row Level Security (RLS) enabled on all tables; private storage buckets configured.

create extension if not exists pgcrypto;

-- 1. DEPARTMENTS
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  live boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. YEARS (for Second Year Onwards: SY, TY, Final Year)
create table if not exists public.years (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('SY', 'TY', 'Final Year')),
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. SUBJECTS
-- First-year subjects have year_id = null, department_id = null, semester = null
-- Second-year onwards subjects require year_id, department_id, and semester (1 or 2)
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  abbreviation text not null,
  year_id uuid references public.years(id) on delete restrict,
  department_id uuid references public.departments(id) on delete restrict,
  semester smallint check (semester in (1, 2)),
  branch_tag text,
  is_practical boolean not null default false,
  group_name text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint subjects_structure_check check (
    (year_id is null and department_id is null and semester is null)
    or
    (year_id is not null and department_id is not null and semester is not null)
  )
);

create index if not exists subjects_year_dept_sem_idx
  on public.subjects (year_id, department_id, semester, sort_order);
create index if not exists subjects_search_idx
  on public.subjects using gin (to_tsvector('simple', name || ' ' || abbreviation));

-- 4. FILES (Public published resources)
create table if not exists public.files (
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
  constraint files_type_category_check check (
    (resource_type = 'question_paper' and exam_category is not null and academic_year is not null)
    or
    (resource_type = 'notes' and exam_category is null)
  )
);

create index if not exists files_subject_type_idx
  on public.files (subject_id, resource_type, exam_category, academic_year desc);
create index if not exists files_title_search_idx
  on public.files using gin (to_tsvector('simple', title));

-- 5. SUBMISSIONS (Student paper contributions awaiting admin moderation)
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  title text check (title is null or char_length(title) <= 180),
  academic_year text not null check (academic_year ~ '^[0-9]{4}-[0-9]{2}$'),
  exam_category text not null check (exam_category in ('UT1', 'SA')),
  contact_email text check (contact_email is null or char_length(contact_email) <= 254),
  file_path text not null unique,
  file_name text not null,
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes between 1 and 20971520),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  file_id uuid references public.files(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists submissions_status_created_idx
  on public.submissions (status, created_at desc);

-- 6. RPC: Increment download counter securely
create or replace function public.increment_file_download(file_uuid uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  update public.files
  set download_count = download_count + 1
  where id = file_uuid and is_published = true
  returning download_count into updated_count;

  if updated_count is null then
    raise exception 'File not found or not published';
  end if;

  return updated_count;
end;
$$;

revoke all on function public.increment_file_download(uuid) from public, anon;
grant execute on function public.increment_file_download(uuid) to service_role;

-- 7. ROW LEVEL SECURITY (RLS)
alter table public.departments enable row level security;
alter table public.years enable row level security;
alter table public.subjects enable row level security;
alter table public.files enable row level security;
alter table public.submissions enable row level security;

-- Public read access policies for catalog structure
drop policy if exists "Public read departments" on public.departments;
create policy "Public read departments"
  on public.departments for select to anon, authenticated using (true);

drop policy if exists "Public read years" on public.years;
create policy "Public read years"
  on public.years for select to anon, authenticated using (true);

drop policy if exists "Public read subjects" on public.subjects;
create policy "Public read subjects"
  on public.subjects for select to anon, authenticated using (true);

drop policy if exists "Public read published files" on public.files;
create policy "Public read published files"
  on public.files for select to anon, authenticated using (is_published = true);

-- Note: No public RLS policies on submissions.
-- All submissions inserts and admin reviews are handled securely through server-side service-role client.

grant select on public.departments, public.years, public.subjects, public.files to anon, authenticated;

-- 8. STORAGE BUCKETS (both private, 20 MB limit, PDF/JPEG/PNG)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-files', 'public-files', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png']),
  ('submissions', 'submissions', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
