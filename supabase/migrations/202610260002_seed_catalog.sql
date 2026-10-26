-- 202610260002_seed_catalog.sql
-- Seed catalog: Departments, Academic Years, First Year subjects, and Computer Engineering SY Semester 1 subjects.
-- Disaster Management (DM) is deliberately EXCLUDED.

-- 1. SEED DEPARTMENTS
insert into public.departments (id, name, slug, live) values
  ('11111111-1111-4111-8111-111111111111', 'Computer Engineering', 'computer-engineering', true),
  ('22222222-2222-4222-8222-222222222222', 'Information Technology', 'information-technology', false),
  ('33333333-3333-4333-8333-333333333333', 'Electronics & Telecommunication', 'electronics-telecommunication', false),
  ('44444444-4444-4444-8444-444444444444', 'Mechanical', 'mechanical', false),
  ('55555555-5555-4555-8555-555555555555', 'Civil', 'civil', false)
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  live = excluded.live;

-- 2. SEED YEARS
insert into public.years (id, code, name, sort_order) values
  ('e1000000-0000-4000-8000-000000000001', 'SY', 'Second Year', 1),
  ('e1000000-0000-4000-8000-000000000002', 'TY', 'Third Year', 2),
  ('e1000000-0000-4000-8000-000000000003', 'Final Year', 'Final Year', 3)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  sort_order = excluded.sort_order;

-- 3. SEED FIRST YEAR SUBJECTS (Common + Branch-specific; DM excluded)
-- First-year subjects have year_id = null, department_id = null, semester = null
insert into public.subjects (
  id, name, abbreviation, year_id, department_id, semester, branch_tag, is_practical, group_name, sort_order
) values
  -- Common (15 subjects)
  ('b1000000-0000-4000-8000-000000000001', 'Mathematics-I', 'M-I', null, null, null, 'Common', false, null, 1),
  ('b1000000-0000-4000-8000-000000000002', 'Mathematics-II', 'M-II', null, null, null, 'Common', false, null, 2),
  ('b1000000-0000-4000-8000-000000000003', 'Programming in C', 'PIC', null, null, null, 'Common', false, null, 3),
  ('b1000000-0000-4000-8000-000000000004', 'Python Programming', 'PP', null, null, null, 'Common', false, null, 4),
  ('b1000000-0000-4000-8000-000000000005', 'Life Skill-I', 'LS-I', null, null, null, 'Common', false, null, 5),
  ('b1000000-0000-4000-8000-000000000006', 'Life Skill-II', 'LS-II', null, null, null, 'Common', false, null, 6),
  ('b1000000-0000-4000-8000-000000000007', 'Engineering Physics', 'EP', null, null, null, 'Common', false, null, 7),
  ('b1000000-0000-4000-8000-000000000008', 'Engineering Chemistry', 'EC', null, null, null, 'Common', false, null, 8),
  ('b1000000-0000-4000-8000-000000000009', 'Engineering Mechanics and Applications', 'EMA', null, null, null, 'Common', false, null, 9),
  ('b1000000-0000-4000-8000-000000000010', 'Basics of Electrical and Electronics Engineering', 'BEEE', null, null, null, 'Common', false, null, 10),
  ('b1000000-0000-4000-8000-000000000011', 'Engineering Graphics and Applications', 'EGA', null, null, null, 'Common', false, null, 11),
  ('b1000000-0000-4000-8000-000000000012', 'Design Thinking and Idea Lab', 'DTIL', null, null, null, 'Common', false, null, 12),
  ('b1000000-0000-4000-8000-000000000013', 'Indian Knowledge System', 'IKS', null, null, null, 'Common', false, null, 13),
  ('b1000000-0000-4000-8000-000000000014', 'Workshop', 'WS', null, null, null, 'Common', false, null, 14),
  ('b1000000-0000-4000-8000-000000000015', 'Communication Skill', 'CS', null, null, null, 'Common', false, null, 15),

  -- Branch-specific (5 subjects)
  ('b1000000-0000-4000-8000-000000000016', 'Fundamentals of Computer Engineering', 'FCE', null, null, null, 'Computer/IT', false, null, 16),
  ('b1000000-0000-4000-8000-000000000017', 'Fundamentals of Civil Engineering', 'ECE', null, null, null, 'Civil', false, null, 17),
  ('b1000000-0000-4000-8000-000000000018', 'CAD', 'CAD', null, null, null, 'Computer/IT', false, null, 18),
  ('b1000000-0000-4000-8000-000000000019', 'Engineering Thermodynamics', 'ETD', null, null, null, 'Mechanical', false, null, 19),
  ('b1000000-0000-4000-8000-000000000020', 'Digital Circuits', 'DC', null, null, null, 'E&TC', false, null, 20)
on conflict (id) do update set
  name = excluded.name,
  abbreviation = excluded.abbreviation,
  branch_tag = excluded.branch_tag,
  sort_order = excluded.sort_order;

-- 4. SEED COMPUTER ENGINEERING SY SEMESTER 1 SUBJECTS
insert into public.subjects (
  id, name, abbreviation, year_id, department_id, semester, branch_tag, is_practical, group_name, sort_order
) values
  ('c1000000-0000-4000-8000-000000000001', 'Discrete Structures', 'DS', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', false, null, 1),
  ('c1000000-0000-4000-8000-000000000002', 'Data Structures', 'DataS', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', false, null, 2),
  ('c1000000-0000-4000-8000-000000000003', 'Object Oriented Programming & Computer Graphics', 'OOP&CG', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', false, null, 3),
  ('c1000000-0000-4000-8000-000000000004', 'Digital Electronics and Computer Organization', 'DE&CO', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', false, null, 4),
  ('c1000000-0000-4000-8000-000000000005', 'Web Technology', 'WT', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', true, null, 5),
  ('c1000000-0000-4000-8000-000000000006', 'Entrepreneurship Development', 'ED', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', false, null, 6),
  ('c1000000-0000-4000-8000-000000000007', 'Universal Human Values', 'UHV', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', false, null, 7),
  ('c1000000-0000-4000-8000-000000000008', 'Digital Marketing', 'OE-DM', 'e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 1, 'Computer/IT', false, 'Open Elective', 8)
on conflict (id) do update set
  name = excluded.name,
  abbreviation = excluded.abbreviation,
  year_id = excluded.year_id,
  department_id = excluded.department_id,
  semester = excluded.semester,
  branch_tag = excluded.branch_tag,
  is_practical = excluded.is_practical,
  group_name = excluded.group_name,
  sort_order = excluded.sort_order;
