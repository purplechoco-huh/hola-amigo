-- 202610260003_sample_data.sql
-- Safe, optional sample data for testing the UI.
-- All sample rows are clearly marked with '[SAMPLE FAKE DATA]' and can be deleted at any time with the delete statement at the bottom.

insert into public.files (
  id, subject_id, resource_type, exam_category, title, academic_year, unit, file_path, file_name, content_type, size_bytes, download_count, is_published
) values
  -- Sample Question Paper for Mathematics-I (Unit Test 1)
  (
    'd1000000-0000-4000-8000-000000000001',
    'b1000000-0000-4000-8000-000000000001', -- Mathematics-I
    'question_paper',
    'UT1',
    '[SAMPLE FAKE DATA] Mathematics-I Unit Test 1 Question Paper (2024-25)',
    '2024-25',
    null,
    'samples/sample_m1_ut1.pdf',
    'sample_m1_ut1.pdf',
    'application/pdf',
    245760, -- 240 KB
    14,
    true
  ),
  -- Sample Question Paper for Mathematics-I (Summative Assessment)
  (
    'd1000000-0000-4000-8000-000000000002',
    'b1000000-0000-4000-8000-000000000001', -- Mathematics-I
    'question_paper',
    'SA',
    '[SAMPLE FAKE DATA] Mathematics-I End Sem / Summative Assessment Paper (2023-24)',
    '2023-24',
    null,
    'samples/sample_m1_sa.pdf',
    'sample_m1_sa.pdf',
    'application/pdf',
    512000, -- 500 KB
    42,
    true
  ),
  -- Sample Notes for Mathematics-I
  (
    'd1000000-0000-4000-8000-000000000003',
    'b1000000-0000-4000-8000-000000000001', -- Mathematics-I
    'notes',
    null,
    '[SAMPLE FAKE DATA] Unit 1 - Differential Calculus Complete Handwritten Notes',
    null,
    'Unit 1',
    'samples/sample_m1_notes.pdf',
    'sample_m1_notes.pdf',
    'application/pdf',
    1048576, -- 1.0 MB
    68,
    true
  ),
  -- Sample Question Paper for Data Structures (Computer Engg SY Sem 1)
  (
    'd1000000-0000-4000-8000-000000000004',
    'c1000000-0000-4000-8000-000000000002', -- Data Structures
    'question_paper',
    'UT1',
    '[SAMPLE FAKE DATA] Data Structures UT1 Paper (2024-25)',
    '2024-25',
    null,
    'samples/sample_ds_ut1.pdf',
    'sample_ds_ut1.pdf',
    'application/pdf',
    314572, -- 307 KB
    25,
    true
  )
on conflict (id) do nothing;

-- To easily delete all sample fake data later, run this single query in the Supabase SQL Editor:
-- DELETE FROM public.files WHERE title LIKE '[SAMPLE FAKE DATA]%';
