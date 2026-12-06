-- ============================================================================
-- StuSync Demonstration Curriculum & Resource Categories Seed (Idempotent)
-- All curriculum rows are marked `is_demo = true` so they can be edited or
-- replaced later in PostgreSQL without modifying frontend code.
-- Run AFTER migrations 001 through 008.
-- ============================================================================

insert into public.resource_categories (slug, name, description, display_order)
values
  ('notes', 'Notes', 'Unit-wise lecture notes and handwritten summaries', 1),
  ('pyqs', 'PYQs', 'Previous year semester and mid-term question papers', 2),
  ('assignments', 'Assignments', 'Assignment sheets and worked peer reference solutions', 3),
  ('practicals', 'Practicals', 'Laboratory manuals, observation templates, and write-ups', 4),
  ('question-banks', 'Question Banks', 'Unit-wise practice question sets and mark banks', 5),
  ('formula-sheets', 'Formula Sheets', 'Concise formula compilations and quick cheat sheets', 6),
  ('viva-questions', 'Viva Questions', 'Oral exam prompts and lab viva preparation Q&As', 7),
  ('revision-material', 'Revision Material', 'Last-minute exam cramming notes and summary decks', 8),
  ('other', 'Other', 'Additional curated study references and campus guides', 9)
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      display_order = excluded.display_order;

with seeded_college as (
  insert into public.colleges (name, short_code, slug, city, state, is_demo)
  values ('JSPM University', 'JSPM', 'jspm-university', 'Pune', 'Maharashtra', true)
  on conflict (short_code) do update
    set name = excluded.name,
        slug = excluded.slug,
        city = excluded.city,
        state = excluded.state,
        is_demo = true
  returning id
),
seeded_course as (
  insert into public.courses (college_id, name, short_code, degree_level, duration_semesters, is_demo)
  select id, 'Bachelor of Technology', 'B.Tech', 'undergraduate', 8, true
  from seeded_college
  on conflict (college_id, short_code) do update
    set name = excluded.name,
        degree_level = excluded.degree_level,
        duration_semesters = excluded.duration_semesters,
        is_demo = true
  returning id, college_id
),
seeded_branches as (
  insert into public.branches (course_id, name, short_code, description, is_demo)
  select
    sc.id,
    b.name,
    b.short_code,
    b.description,
    true
  from seeded_course sc
  cross join (
    values
      ('ENTC', 'Electronics and Telecommunication Engineering', 'Demonstration curriculum for Electronics & Telecommunication Engineering'),
      ('CSE', 'Computer Science and Engineering', 'Demonstration curriculum for Computer Science & Engineering'),
      ('IT', 'Information Technology', 'Demonstration curriculum for Information Technology'),
      ('MECH', 'Mechanical Engineering', 'Demonstration curriculum for Mechanical Engineering'),
      ('CIVIL', 'Civil Engineering', 'Demonstration curriculum for Civil Engineering'),
      ('AIDS', 'AI and Data Science', 'Demonstration curriculum for Artificial Intelligence & Data Science'),
      ('EE', 'Electrical Engineering', 'Demonstration curriculum for Electrical Engineering')
  ) as b (short_code, name, description)
  on conflict (course_id, short_code) do update
    set name = excluded.name,
        description = excluded.description,
        is_demo = true
  returning id, course_id, short_code, name
),
seeded_semesters as (
  insert into public.semesters (branch_id, semester_number, label, is_demo)
  select
    sb.id,
    sem_num,
    'Semester ' || sem_num,
    true
  from seeded_branches sb
  cross join generate_series(1, 8) as sem_num
  on conflict (branch_id, semester_number) do update
    set label = excluded.label,
        is_demo = true
  returning id, branch_id, semester_number
),
seeded_subjects as (
  insert into public.subjects (code, name, description, credits, is_demo)
  values
    ('MATH101', 'Engineering Mathematics I', 'Matrices, calculus, partial differentiation, ODEs, and multiple integrals (Demo)', 4, true),
    ('PHY101', 'Engineering Physics', 'Wave optics, quantum basics, lasers, fiber optics, and semiconductor physics (Demo)', 4, true),
    ('CHEM101', 'Engineering Chemistry', 'Water technology, electrochemistry, polymers, and spectroscopy (Demo)', 4, true),
    ('FEEE102', 'FEEE', 'Fundamentals of Electrical & Electronics Engineering (Demo)', 4, true),
    ('COA103', 'Computer Organization and Architecture', 'Instruction formats, processor pipelining, and memory hierarchy (Demo)', 3, true),
    ('PROG104', 'Programming Fundamentals', 'Problem solving, control flow, functions, arrays, and structured programming (Demo)', 4, true)
  on conflict (code) do update
    set name = excluded.name,
        description = excluded.description,
        credits = excluded.credits,
        is_demo = true
  returning id, code, credits
),
sem1_links as (
  insert into public.curriculum_subjects (semester_id, subject_id, credits, is_elective, display_order, is_demo)
  select
    s.id,
    sub.id,
    sub.credits,
    false,
    mapping.display_order,
    true
  from seeded_semesters s
  join seeded_branches b on b.id = s.branch_id
  join (
    values
      ('ENTC', 'MATH101', 1), ('CSE', 'MATH101', 1), ('IT', 'MATH101', 1), ('MECH', 'MATH101', 1), ('CIVIL', 'MATH101', 1), ('AIDS', 'MATH101', 1), ('EE', 'MATH101', 1),
      ('ENTC', 'PHY101', 2),  ('CSE', 'PHY101', 2),  ('IT', 'PHY101', 2),  ('MECH', 'PHY101', 2),  ('CIVIL', 'PHY101', 2),  ('AIDS', 'PHY101', 2),  ('EE', 'PHY101', 2),
      ('ENTC', 'CHEM101', 3), ('CSE', 'CHEM101', 3), ('IT', 'CHEM101', 3), ('MECH', 'CHEM101', 3), ('CIVIL', 'CHEM101', 3), ('AIDS', 'CHEM101', 3), ('EE', 'CHEM101', 3),
      ('ENTC', 'FEEE102', 4), ('CSE', 'FEEE102', 4), ('IT', 'FEEE102', 4), ('MECH', 'FEEE102', 4), ('CIVIL', 'FEEE102', 4), ('AIDS', 'FEEE102', 4), ('EE', 'FEEE102', 4),
      ('ENTC', 'PROG104', 5), ('CSE', 'PROG104', 5), ('IT', 'PROG104', 5), ('MECH', 'PROG104', 5), ('CIVIL', 'PROG104', 5), ('AIDS', 'PROG104', 5), ('EE', 'PROG104', 5),
      ('ENTC', 'COA103', 6),  ('CSE', 'COA103', 6),  ('IT', 'COA103', 6),  ('AIDS', 'COA103', 6)
  ) as mapping (branch_code, subject_code, display_order)
    on mapping.branch_code = b.short_code
  join seeded_subjects sub on sub.code = mapping.subject_code
  where s.semester_number = 1
  on conflict (semester_id, subject_id) do update
    set credits = excluded.credits,
        display_order = excluded.display_order,
        is_demo = true
  returning id
),
seeded_units as (
  insert into public.units (subject_id, unit_number, title, description, is_demo)
  select
    sub.id,
    u.unit_number,
    u.title,
    u.description,
    true
  from seeded_subjects sub
  join (
    values
      ('MATH101', 1, 'Matrices & Linear Systems', 'Rank of a matrix, eigenvalues, and Cayley-Hamilton theorem'),
      ('MATH101', 2, 'Differential Calculus', 'Successive differentiation, Leibnitz theorem, and Taylor series'),
      ('MATH101', 3, 'Partial Differentiation', 'Euler theorem, Jacobians, and multivariable extrema'),
      ('MATH101', 4, 'Ordinary Differential Equations', 'First-order and higher-order linear ODEs'),
      ('MATH101', 5, 'Multiple Integrals', 'Double and triple integration, change of order, and volumes'),
      ('PHY101', 1, 'Wave Optics & Quantum Basics', 'Interference, diffraction, and wave-particle duality'),
      ('PHY101', 2, 'Lasers & Optical Fibers', 'Stimulated emission, optical resonators, and numerical aperture'),
      ('PHY101', 3, 'Semiconductor Physics', 'Energy bands, Fermi level, and Hall effect'),
      ('CHEM101', 1, 'Water Technology & Treatment', 'Hardness estimation, softening methods, and desalination'),
      ('CHEM101', 2, 'Electrochemistry & Batteries', 'Conductance, electrode potentials, and modern energy storage'),
      ('CHEM101', 3, 'Engineering Polymers & Corrosion', 'Polymerization mechanisms, composites, and corrosion control'),
      ('FEEE102', 1, 'DC Circuits & Network Theorems', 'Mesh/nodal analysis, Thevenin, and Superposition theorems'),
      ('FEEE102', 2, 'Single-Phase AC Circuits', 'Phasor diagrams, RLC resonance, and power factor'),
      ('FEEE102', 3, 'Semiconductor Devices & Rectifiers', 'PN junction diodes, Zener regulators, and BJT basics'),
      ('COA103', 1, 'Computer Arithmetic & Instruction Formats', 'Register transfer, addressing modes, and ALU basics'),
      ('COA103', 2, 'Processor Organization & Pipelining', 'Control unit design, pipelining, and hazards'),
      ('COA103', 3, 'Memory Hierarchy & I/O', 'Cache mapping, virtual memory, and interrupts'),
      ('PROG104', 1, 'Algorithms, Flowcharts & C/Python Basics', 'Variables, data types, operators, and structured control flow'),
      ('PROG104', 2, 'Functions, Recursion & Modular Design', 'Scope, call stack, and recursive problem solving'),
      ('PROG104', 3, 'Arrays, Strings & Pointers/References', 'Searching, sorting, and memory-safe indexing'),
      ('PROG104', 4, 'Structures, Files & Debugging', 'Composite records, file I/O, and unit testing basics')
  ) as u (subject_code, unit_number, title, description)
    on u.subject_code = sub.code
  on conflict (subject_id, unit_number) do update
    set title = excluded.title,
        description = excluded.description,
        is_demo = true
  returning id
),
campus_community as (
  insert into public.communities (college_id, course_id, branch_id, semester_id, name, slug, description, visibility, is_demo)
  select
    sc.college_id,
    sc.id,
    null,
    null,
    'JSPM University · B.Tech Common Hub (Demo)',
    'jspm-btech-common-hub',
    'Cross-branch demonstration community for common first-year B.Tech notes, PYQs, and campus guides.',
    'public',
    true
  from seeded_course sc
  on conflict (slug) do update
    set name = excluded.name,
        description = excluded.description,
        visibility = excluded.visibility,
        is_demo = true
  returning id
)
insert into public.communities (college_id, course_id, branch_id, semester_id, name, slug, description, visibility, is_demo)
select
  sc.college_id,
  sb.course_id,
  sb.id,
  null,
  'JSPM · B.Tech ' || sb.short_code || ' Community (Demo)',
  'jspm-btech-' || lower(sb.short_code),
  'Demonstration student community for ' || sb.name || ' across Semesters 1–8.',
  'public',
  true
from seeded_branches sb
join seeded_course sc on sc.id = sb.course_id
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      visibility = excluded.visibility,
      is_demo = true;
