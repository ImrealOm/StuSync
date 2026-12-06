-- ============================================================================
-- StuSync Sample Academic Hierarchy Seed (Optional & Idempotent)
-- Seeds JSPM University -> B.Tech -> E&TC -> Semester 1 -> Subjects & Units
-- Run AFTER supabase/migrations/001_initial_schema.sql
-- ============================================================================

with inserted_college as (
  insert into public.colleges (name, short_code, city, state)
  values ('JSPM University', 'JSPM', 'Pune', 'Maharashtra')
  on conflict (short_code) do update
    set name = excluded.name,
        city = excluded.city,
        state = excluded.state
  returning id
),
inserted_course as (
  insert into public.degree_courses (college_id, name, short_code, duration_semesters)
  select id, 'Bachelor of Technology', 'B.Tech', 8
  from inserted_college
  on conflict (college_id, short_code) do update
    set name = excluded.name
  returning id
),
inserted_branch as (
  insert into public.branches (degree_course_id, name, short_code)
  select id, 'Electronics and Telecommunication Engineering', 'ENTC'
  from inserted_course
  on conflict (degree_course_id, short_code) do update
    set name = excluded.name
  returning id
),
inserted_semester as (
  insert into public.semesters (branch_id, semester_number, label)
  select id, 1, 'Semester 1'
  from inserted_branch
  on conflict (branch_id, semester_number) do update
    set label = excluded.label
  returning id
),
inserted_subjects as (
  insert into public.subjects (semester_id, code, name, credits)
  select
    inserted_semester.id,
    subject_row.code,
    subject_row.name,
    subject_row.credits
  from inserted_semester
  cross join (
    values
      ('MATH101', 'Engineering Mathematics I', 4),
      ('PHY101', 'Engineering Physics', 4),
      ('FEEE102', 'Fundamentals of Electrical & Electronics Engineering', 4),
      ('COA103', 'Computer Organization & Architecture', 3),
      ('PHY101L', 'Engineering Physics Lab', 1)
  ) as subject_row (code, name, credits)
  on conflict (semester_id, code) do update
    set name = excluded.name,
        credits = excluded.credits
  returning id, code
)
insert into public.units (subject_id, unit_number, title, description)
select
  inserted_subjects.id,
  unit_row.unit_number,
  unit_row.title,
  unit_row.description
from inserted_subjects
join (
  values
    ('MATH101', 1, 'Matrices & Linear Systems', 'Rank of a matrix, linear dependence, eigenvalues, and Cayley-Hamilton theorem'),
    ('MATH101', 2, 'Differential Calculus', 'Successive differentiation, Leibnitz theorem, and Taylor/Maclaurin series'),
    ('MATH101', 3, 'Partial Differentiation', 'Euler theorem, Jacobians, and maxima/minima of multivariable functions'),
    ('MATH101', 4, 'Ordinary Differential Equations', 'First-order and higher-order linear ODEs with engineering applications'),
    ('MATH101', 5, 'Multiple Integrals', 'Double and triple integration, change of order, and volume applications'),
    ('PHY101', 1, 'Wave Optics & Quantum Basics', 'Interference, diffraction, and wave-particle duality'),
    ('PHY101', 2, 'Lasers & Optical Fibers', 'Stimulated emission, optical resonators, numerical aperture, and attenuation'),
    ('PHY101', 3, 'Semiconductor Physics', 'Energy bands, Fermi level, Hall effect, and carrier transport'),
    ('FEEE102', 1, 'DC Circuits & Network Theorems', 'Kirchhoff laws, mesh/nodal analysis, Thevenin, and Superposition theorems'),
    ('FEEE102', 2, 'DC & Single-Phase AC Circuits', 'Phasor diagrams, RLC series/parallel resonance, and power factor'),
    ('FEEE102', 3, 'Semiconductor Devices & Rectifiers', 'PN junction diodes, Zener regulators, half-wave/bridge rectifiers, and BJT basics'),
    ('COA103', 1, 'Computer Arithmetic & Instruction Formats', 'Register transfer, addressing modes, and ALU basics'),
    ('COA103', 2, 'Processor Organization & Pipelining', 'Control unit design, instruction pipelining, and pipeline hazards'),
    ('COA103', 3, 'Memory Hierarchy & I/O', 'Cache mapping, virtual memory, and interrupt-driven I/O'),
    ('PHY101L', 1, 'Core Physics Experiments', 'Laboratory manuals, apparatus diagrams, and viva guides')
) as unit_row (subject_code, unit_number, title, description)
  on unit_row.subject_code = inserted_subjects.code
on conflict (subject_id, unit_number) do update
  set title = excluded.title,
      description = excluded.description;
