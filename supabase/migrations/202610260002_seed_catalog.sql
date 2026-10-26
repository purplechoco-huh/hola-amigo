-- Confirmed initial catalog. Disaster Management is intentionally excluded.

insert into public.departments (id, name, slug, live) values
  ('11111111-1111-4111-8111-111111111111', 'Computer Engineering', 'computer-engineering', true),
  ('22222222-2222-4222-8222-222222222222', 'Information Technology', 'information-technology', false),
  ('33333333-3333-4333-8333-333333333333', 'Electronics & Telecommunication (E&TC)', 'electronics-telecommunication', false),
  ('44444444-4444-4444-8444-444444444444', 'Mechanical', 'mechanical', false),
  ('55555555-5555-4555-8555-555555555555', 'Civil', 'civil', false)
on conflict (id) do update set name = excluded.name, slug = excluded.slug, live = excluded.live;

insert into public.study_terms (id, department_id, year_code, semester) values
  ('a1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'SY', 1),
  ('a1000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'SY', 2),
  ('a1000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'TY', 1),
  ('a1000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'TY', 2),
  ('a1000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'Final Year', 1),
  ('a1000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'Final Year', 2)
on conflict (id) do nothing;

insert into public.subjects (
  id, name, abbreviation, year_code, branch_tag, department_id, term_id, semester, practical, elective_group, sort_order
) values
  ('b1000000-0000-4000-8000-000000000001', 'Mathematics-I', 'M-I', 'first_year', 'Common', null, null, null, false, null, 1),
  ('b1000000-0000-4000-8000-000000000002', 'Mathematics-II', 'M-II', 'first_year', 'Common', null, null, null, false, null, 2),
  ('b1000000-0000-4000-8000-000000000003', 'Programming in C', 'PIC', 'first_year', 'Common', null, null, null, false, null, 3),
  ('b1000000-0000-4000-8000-000000000004', 'Python Programming', 'PP', 'first_year', 'Common', null, null, null, false, null, 4),
  ('b1000000-0000-4000-8000-000000000005', 'Life Skill-I', 'LS-I', 'first_year', 'Common', null, null, null, false, null, 5),
  ('b1000000-0000-4000-8000-000000000006', 'Life Skill-II', 'LS-II', 'first_year', 'Common', null, null, null, false, null, 6),
  ('b1000000-0000-4000-8000-000000000007', 'Engineering Physics', 'EP', 'first_year', 'Common', null, null, null, false, null, 7),
  ('b1000000-0000-4000-8000-000000000008', 'Engineering Chemistry', 'EC', 'first_year', 'Common', null, null, null, false, null, 8),
  ('b1000000-0000-4000-8000-000000000009', 'Engineering Mechanics and Applications', 'EMA', 'first_year', 'Common', null, null, null, false, null, 9),
  ('b1000000-0000-4000-8000-000000000010', 'Basics of Electrical and Electronics Engineering', 'BEEE', 'first_year', 'Common', null, null, null, false, null, 10),
  ('b1000000-0000-4000-8000-000000000011', 'Engineering Graphics and Applications', 'EGA', 'first_year', 'Common', null, null, null, false, null, 11),
  ('b1000000-0000-4000-8000-000000000012', 'Design Thinking and Idea Lab', 'DTIL', 'first_year', 'Common', null, null, null, false, null, 12),
  ('b1000000-0000-4000-8000-000000000013', 'Indian Knowledge System', 'IKS', 'first_year', 'Common', null, null, null, false, null, 13),
  ('b1000000-0000-4000-8000-000000000014', 'Workshop', 'WS', 'first_year', 'Common', null, null, null, false, null, 14),
  ('b1000000-0000-4000-8000-000000000015', 'Communication Skill', 'CS', 'first_year', 'Common', null, null, null, false, null, 15),
  ('b1000000-0000-4000-8000-000000000016', 'Fundamentals of Computer Engineering', 'FCE', 'first_year', 'Computer/IT', null, null, null, false, null, 16),
  ('b1000000-0000-4000-8000-000000000017', 'Fundamentals of Civil Engineering', 'ECE', 'first_year', 'Civil', null, null, null, false, null, 17),
  ('b1000000-0000-4000-8000-000000000018', 'CAD', 'CAD', 'first_year', 'Computer/IT', null, null, null, false, null, 18),
  ('b1000000-0000-4000-8000-000000000019', 'Engineering Thermodynamics', 'ETD', 'first_year', 'Mechanical', null, null, null, false, null, 19),
  ('b1000000-0000-4000-8000-000000000020', 'Digital Circuits', 'DC', 'first_year', 'E&TC', null, null, null, false, null, 20),
  ('c1000000-0000-4000-8000-000000000001', 'Discrete Structures', 'DS', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, false, null, 1),
  ('c1000000-0000-4000-8000-000000000002', 'Data Structures', 'DataS', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, false, null, 2),
  ('c1000000-0000-4000-8000-000000000003', 'Object Oriented Programming & Computer Graphics', 'OOP&CG', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, false, null, 3),
  ('c1000000-0000-4000-8000-000000000004', 'Digital Electronics and Computer Organization', 'DE&CO', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, false, null, 4),
  ('c1000000-0000-4000-8000-000000000005', 'Web Technology', 'WT', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, true, null, 5),
  ('c1000000-0000-4000-8000-000000000006', 'Entrepreneurship Development', 'ED', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, false, null, 6),
  ('c1000000-0000-4000-8000-000000000007', 'Universal Human Values', 'UHV', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, false, null, 7),
  ('c1000000-0000-4000-8000-000000000008', 'Digital Marketing', 'OE-DM', 'SY', 'Computer/IT', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000001', 1, false, 'Open Elective', 8)
on conflict (id) do update set
  name = excluded.name,
  abbreviation = excluded.abbreviation,
  year_code = excluded.year_code,
  branch_tag = excluded.branch_tag,
  department_id = excluded.department_id,
  term_id = excluded.term_id,
  semester = excluded.semester,
  practical = excluded.practical,
  elective_group = excluded.elective_group,
  sort_order = excluded.sort_order;
