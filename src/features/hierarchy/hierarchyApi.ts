import { formatSupabaseError, getSupabaseClient } from '@/lib/supabase'
import type {
  Branch,
  College,
  DegreeCourse,
  Semester,
  Subject,
  Unit,
} from '@/types/academic'
import type { Tables } from '@/types/database'

function mapCollege(row: Tables<'colleges'>): College {
  return {
    id: row.id,
    name: row.name,
    shortCode: row.short_code,
    city: row.city,
    state: row.state,
    createdAt: row.created_at,
  }
}

function mapDegreeCourse(row: Tables<'degree_courses'>): DegreeCourse {
  return {
    id: row.id,
    collegeId: row.college_id,
    name: row.name,
    shortCode: row.short_code,
    durationSemesters: row.duration_semesters,
    createdAt: row.created_at,
  }
}

function mapBranch(row: Tables<'branches'>): Branch {
  return {
    id: row.id,
    degreeCourseId: row.degree_course_id,
    name: row.name,
    shortCode: row.short_code,
    createdAt: row.created_at,
  }
}

function mapSemester(row: Tables<'semesters'>): Semester {
  return {
    id: row.id,
    branchId: row.branch_id,
    semesterNumber: row.semester_number,
    label: row.label,
    createdAt: row.created_at,
  }
}

function mapSubject(row: Tables<'subjects'>): Subject {
  return {
    id: row.id,
    semesterId: row.semester_id,
    code: row.code,
    name: row.name,
    credits: row.credits,
    createdAt: row.created_at,
  }
}

function mapUnit(row: Tables<'units'>): Unit {
  return {
    id: row.id,
    subjectId: row.subject_id,
    unitNumber: row.unit_number,
    title: row.title,
    description: row.description,
    createdAt: row.created_at,
  }
}

export interface HierarchyCatalog {
  colleges: College[]
  degreeCourses: DegreeCourse[]
  branches: Branch[]
  semesters: Semester[]
  subjects: Subject[]
  units: Unit[]
}

export async function fetchColleges(): Promise<College[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('colleges')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load colleges.'))
  }

  return (data ?? []).map(mapCollege)
}

export async function fetchDegreeCourses(collegeId: string): Promise<DegreeCourse[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('degree_courses')
    .select('*')
    .eq('college_id', collegeId)
    .order('name', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load degree courses.'))
  }

  return (data ?? []).map(mapDegreeCourse)
}

export async function fetchBranches(degreeCourseId: string): Promise<Branch[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('branches')
    .select('*')
    .eq('degree_course_id', degreeCourseId)
    .order('name', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load branches.'))
  }

  return (data ?? []).map(mapBranch)
}

export async function fetchSemesters(branchId: string): Promise<Semester[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('semesters')
    .select('*')
    .eq('branch_id', branchId)
    .order('semester_number', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load semesters.'))
  }

  return (data ?? []).map(mapSemester)
}

export async function fetchSubjects(semesterId: string): Promise<Subject[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('subjects')
    .select('*')
    .eq('semester_id', semesterId)
    .order('code', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load subjects.'))
  }

  return (data ?? []).map(mapSubject)
}

export async function fetchUnits(subjectId: string): Promise<Unit[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('units')
    .select('*')
    .eq('subject_id', subjectId)
    .order('unit_number', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load units.'))
  }

  return (data ?? []).map(mapUnit)
}

export async function fetchHierarchyCatalog(): Promise<HierarchyCatalog> {
  const client = getSupabaseClient()

  const [
    collegesRes,
    coursesRes,
    branchesRes,
    semestersRes,
    subjectsRes,
    unitsRes,
  ] = await Promise.all([
    client.from('colleges').select('*').order('name', { ascending: true }),
    client.from('degree_courses').select('*').order('name', { ascending: true }),
    client.from('branches').select('*').order('name', { ascending: true }),
    client.from('semesters').select('*').order('semester_number', { ascending: true }),
    client.from('subjects').select('*').order('code', { ascending: true }),
    client.from('units').select('*').order('unit_number', { ascending: true }),
  ])

  const firstError =
    collegesRes.error ||
    coursesRes.error ||
    branchesRes.error ||
    semestersRes.error ||
    subjectsRes.error ||
    unitsRes.error

  if (firstError) {
    throw new Error(
      formatSupabaseError(firstError, 'Failed to load academic hierarchy from Supabase.'),
    )
  }

  return {
    colleges: (collegesRes.data ?? []).map(mapCollege),
    degreeCourses: (coursesRes.data ?? []).map(mapDegreeCourse),
    branches: (branchesRes.data ?? []).map(mapBranch),
    semesters: (semestersRes.data ?? []).map(mapSemester),
    subjects: (subjectsRes.data ?? []).map(mapSubject),
    units: (unitsRes.data ?? []).map(mapUnit),
  }
}

export interface EnsureUnitInput {
  subjectId: string
  unitNumber: number
  title: string
  description?: string
}

export async function ensureUnit(input: EnsureUnitInput): Promise<Unit> {
  const client = getSupabaseClient()
  const { data, error } = await client.rpc('ensure_unit', {
    target_subject_id: input.subjectId,
    target_unit_number: input.unitNumber,
    target_title: input.title.trim(),
    target_description: input.description?.trim() || undefined,
  })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to create or retrieve unit.'))
  }

  if (!data) {
    throw new Error('Unit RPC returned no data.')
  }

  return mapUnit(data)
}
