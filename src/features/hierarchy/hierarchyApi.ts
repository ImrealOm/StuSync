import { formatSupabaseError, getSupabaseClient } from '@/lib/supabase'
import type {
  AcademicEntityRequest,
  Branch,
  College,
  Community,
  Course,
  CurriculumSubject,
  ResourceCategory,
  Semester,
  Subject,
  Unit,
} from '@/types/academic'
import type {
  AcademicEntityTypeDb,
  CommunityVisibilityDb,
  Json,
  Tables,
} from '@/types/database'

const COMMUNITY_VISIBILITIES = new Set<CommunityVisibilityDb>([
  'public',
  'campus',
  'members_only',
])

const ENTITY_TYPES = new Set<AcademicEntityTypeDb>([
  'college',
  'course',
  'branch',
  'semester',
  'subject',
  'curriculum_subject',
  'unit',
])

type CurriculumSubjectQueryRow = Tables<'curriculum_subjects'> & {
  subject: {
    id: string
    code: string
    name: string
    description: string | null
  } | null
}

function normalizeCommunityVisibility(value: string): CommunityVisibilityDb {
  return COMMUNITY_VISIBILITIES.has(value as CommunityVisibilityDb)
    ? (value as CommunityVisibilityDb)
    : 'public'
}

function normalizeEntityType(value: string): AcademicEntityTypeDb {
  return ENTITY_TYPES.has(value as AcademicEntityTypeDb)
    ? (value as AcademicEntityTypeDb)
    : 'subject'
}

function normalizeEntityRequestStatus(
  value: string,
): AcademicEntityRequest['status'] {
  if (value === 'approved' || value === 'rejected') return value
  return 'pending'
}

function mapCollege(row: Tables<'colleges'>): College {
  return {
    id: row.id,
    name: row.name,
    shortCode: row.short_code,
    slug: row.slug,
    city: row.city,
    state: row.state,
    website: row.website,
    isDemo: row.is_demo,
    createdAt: row.created_at,
  }
}

function mapCourse(row: Tables<'courses'>): Course {
  return {
    id: row.id,
    collegeId: row.college_id,
    name: row.name,
    shortCode: row.short_code,
    degreeLevel: row.degree_level,
    durationSemesters: row.duration_semesters,
    isDemo: row.is_demo,
    createdAt: row.created_at,
  }
}

function mapBranch(row: Tables<'branches'>): Branch {
  return {
    id: row.id,
    courseId: row.course_id,
    name: row.name,
    shortCode: row.short_code,
    description: row.description,
    isDemo: row.is_demo,
    createdAt: row.created_at,
  }
}

function mapSemester(row: Tables<'semesters'>): Semester {
  return {
    id: row.id,
    branchId: row.branch_id,
    semesterNumber: row.semester_number,
    label: row.label,
    isDemo: row.is_demo,
    createdAt: row.created_at,
  }
}

function mapSubject(row: Tables<'subjects'>): Subject {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    credits: row.credits,
    isDemo: row.is_demo,
    createdAt: row.created_at,
  }
}

function mapCurriculumSubject(row: CurriculumSubjectQueryRow): CurriculumSubject {
  return {
    id: row.id,
    semesterId: row.semester_id,
    subjectId: row.subject_id,
    credits: row.credits,
    isElective: row.is_elective,
    displayOrder: row.display_order,
    isDemo: row.is_demo,
    subjectCode: row.subject?.code ?? '',
    subjectName: row.subject?.name ?? 'Untitled Subject',
    subjectDescription: row.subject?.description ?? null,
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
    isDemo: row.is_demo,
    createdAt: row.created_at,
  }
}

function mapResourceCategory(row: Tables<'resource_categories'>): ResourceCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    displayOrder: row.display_order,
  }
}

function mapCommunity(row: Tables<'communities'>): Community {
  return {
    id: row.id,
    collegeId: row.college_id,
    courseId: row.course_id,
    branchId: row.branch_id,
    semesterId: row.semester_id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    visibility: normalizeCommunityVisibility(row.visibility),
    isDemo: row.is_demo,
    createdAt: row.created_at,
  }
}

function mapAcademicEntityRequest(
  row: Tables<'academic_entity_requests'>,
): AcademicEntityRequest {
  return {
    id: row.id,
    requesterId: row.requester_id,
    entityType: normalizeEntityType(row.entity_type),
    parentId: row.parent_id,
    proposedData: row.proposed_data,
    reason: row.reason,
    status: normalizeEntityRequestStatus(row.status),
    reviewedBy: row.reviewed_by,
    reviewNotes: row.review_notes,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  }
}

export interface HierarchyCatalog {
  colleges: College[]
  courses: Course[]
  branches: Branch[]
  semesters: Semester[]
  subjects: Subject[]
  curriculumSubjects: CurriculumSubject[]
  units: Unit[]
  resourceCategories: ResourceCategory[]
  communities: Community[]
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

export async function fetchCourses(collegeId: string): Promise<Course[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('courses')
    .select('*')
    .eq('college_id', collegeId)
    .order('name', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load courses.'))
  }

  return (data ?? []).map(mapCourse)
}

export async function fetchBranches(courseId: string): Promise<Branch[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('branches')
    .select('*')
    .eq('course_id', courseId)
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

export async function fetchCurriculumSubjects(
  semesterId: string,
): Promise<CurriculumSubject[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('curriculum_subjects')
    .select(
      '*, subject:subjects!curriculum_subjects_subject_id_fkey(id, code, name, description)',
    )
    .eq('semester_id', semesterId)
    .order('display_order', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load curriculum subjects.'))
  }

  return ((data ?? []) as CurriculumSubjectQueryRow[]).map(mapCurriculumSubject)
}

export async function fetchSubjects(): Promise<Subject[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('subjects')
    .select('*')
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

export async function fetchResourceCategories(): Promise<ResourceCategory[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('resource_categories')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load resource categories.'))
  }

  return (data ?? []).map(mapResourceCategory)
}

export async function fetchCommunities(): Promise<Community[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('communities')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load communities.'))
  }

  return (data ?? []).map(mapCommunity)
}

export async function fetchHierarchyCatalog(): Promise<HierarchyCatalog> {
  const client = getSupabaseClient()

  const [
    collegesRes,
    coursesRes,
    branchesRes,
    semestersRes,
    subjectsRes,
    curriculumRes,
    unitsRes,
    categoriesRes,
    communitiesRes,
  ] = await Promise.all([
    client.from('colleges').select('*').order('name', { ascending: true }),
    client.from('courses').select('*').order('name', { ascending: true }),
    client.from('branches').select('*').order('name', { ascending: true }),
    client.from('semesters').select('*').order('semester_number', { ascending: true }),
    client.from('subjects').select('*').order('code', { ascending: true }),
    client
      .from('curriculum_subjects')
      .select(
        '*, subject:subjects!curriculum_subjects_subject_id_fkey(id, code, name, description)',
      )
      .order('display_order', { ascending: true }),
    client.from('units').select('*').order('unit_number', { ascending: true }),
    client
      .from('resource_categories')
      .select('*')
      .order('display_order', { ascending: true }),
    client.from('communities').select('*').order('name', { ascending: true }),
  ])

  const firstError =
    collegesRes.error ||
    coursesRes.error ||
    branchesRes.error ||
    semestersRes.error ||
    subjectsRes.error ||
    curriculumRes.error ||
    unitsRes.error ||
    categoriesRes.error ||
    communitiesRes.error

  if (firstError) {
    throw new Error(
      formatSupabaseError(
        firstError,
        'Failed to load academic hierarchy from Supabase.',
      ),
    )
  }

  return {
    colleges: (collegesRes.data ?? []).map(mapCollege),
    courses: (coursesRes.data ?? []).map(mapCourse),
    branches: (branchesRes.data ?? []).map(mapBranch),
    semesters: (semestersRes.data ?? []).map(mapSemester),
    subjects: (subjectsRes.data ?? []).map(mapSubject),
    curriculumSubjects: (
      (curriculumRes.data ?? []) as CurriculumSubjectQueryRow[]
    ).map(mapCurriculumSubject),
    units: (unitsRes.data ?? []).map(mapUnit),
    resourceCategories: (categoriesRes.data ?? []).map(mapResourceCategory),
    communities: (communitiesRes.data ?? []).map(mapCommunity),
  }
}

export async function fetchAcademicEntityRequests(
  requesterId?: string,
): Promise<AcademicEntityRequest[]> {
  const client = getSupabaseClient()
  let query = client
    .from('academic_entity_requests')
    .select('*')
    .order('created_at', { ascending: false })

  if (requesterId) {
    query = query.eq('requester_id', requesterId)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(
      formatSupabaseError(error, 'Failed to load academic structure requests.'),
    )
  }

  return (data ?? []).map(mapAcademicEntityRequest)
}

export interface SubmitAcademicEntityRequestInput {
  requesterId: string
  entityType: AcademicEntityTypeDb
  parentId?: string | null
  proposedData: Record<string, Json>
  reason?: string
}

export async function submitAcademicEntityRequest(
  input: SubmitAcademicEntityRequestInput,
): Promise<AcademicEntityRequest> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('academic_entity_requests')
    .insert({
      requester_id: input.requesterId,
      entity_type: input.entityType,
      parent_id: input.parentId ?? null,
      proposed_data: input.proposedData,
      reason: input.reason?.trim() || null,
    })
    .select('*')
    .single()

  if (error) {
    throw new Error(
      formatSupabaseError(
        error,
        'Failed to submit academic structure request.',
      ),
    )
  }

  return mapAcademicEntityRequest(data)
}

export interface ReviewAcademicEntityRequestInput {
  requestId: string
  decision: 'approved' | 'rejected'
  notes?: string
}

export async function reviewAcademicEntityRequest(
  input: ReviewAcademicEntityRequestInput,
): Promise<AcademicEntityRequest> {
  const client = getSupabaseClient()
  const { data, error } = await client.rpc('review_academic_entity_request', {
    target_request_id: input.requestId,
    decision: input.decision,
    notes: input.notes?.trim() || undefined,
  })

  if (error) {
    throw new Error(
      formatSupabaseError(
        error,
        'Failed to review academic structure request.',
      ),
    )
  }

  if (!data) {
    throw new Error('Review request RPC returned no data.')
  }

  return mapAcademicEntityRequest(data)
}
