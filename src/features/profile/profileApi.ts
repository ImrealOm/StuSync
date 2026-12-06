import type { User } from '@supabase/supabase-js'
import { formatSupabaseError, getSupabaseClient } from '@/lib/supabase'

export interface StudentProfile {
  id: string
  fullName: string
  collegeId: string | null
  collegeName: string | null
  collegeShortCode: string | null
  degreeCourseId: string | null
  degreeCourseName: string | null
  degreeCourseShortCode: string | null
  branchId: string | null
  branchName: string | null
  branchShortCode: string | null
  currentSemester: number | null
  graduationYear: number | null
  avatarUrl: string | null
  createdAt: string
  updatedAt: string
}

export interface UpdateStudentProfileInput {
  fullName: string
  collegeId: string | null
  degreeCourseId: string | null
  branchId: string | null
  currentSemester: number | null
  graduationYear: number | null
}

const PROFILE_SELECT = `
  id,
  full_name,
  college_id,
  degree_course_id,
  branch_id,
  current_semester,
  graduation_year,
  avatar_url,
  created_at,
  updated_at,
  college:colleges!profiles_college_id_fkey ( name, short_code ),
  degree_course:degree_courses!profiles_degree_course_id_fkey ( name, short_code ),
  branch:branches!profiles_branch_id_fkey ( name, short_code )
`

interface ProfileQueryRow {
  id: string
  full_name: string
  college_id: string | null
  degree_course_id: string | null
  branch_id: string | null
  current_semester: number | null
  graduation_year: number | null
  avatar_url: string | null
  created_at: string
  updated_at: string
  college: { name: string; short_code: string } | null
  degree_course: { name: string; short_code: string } | null
  branch: { name: string; short_code: string } | null
}

function mapProfileRow(row: ProfileQueryRow): StudentProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    collegeId: row.college_id,
    collegeName: row.college?.name ?? null,
    collegeShortCode: row.college?.short_code ?? null,
    degreeCourseId: row.degree_course_id,
    degreeCourseName: row.degree_course?.name ?? null,
    degreeCourseShortCode: row.degree_course?.short_code ?? null,
    branchId: row.branch_id,
    branchName: row.branch?.name ?? null,
    branchShortCode: row.branch?.short_code ?? null,
    currentSemester: row.current_semester,
    graduationYear: row.graduation_year,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function fetchStudentProfile(
  userId: string,
): Promise<StudentProfile | null> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load student profile.'))
  }

  return data ? mapProfileRow(data as unknown as ProfileQueryRow) : null
}

export async function ensureStudentProfile(user: User): Promise<StudentProfile> {
  const existing = await fetchStudentProfile(user.id)
  if (existing) return existing

  const client = getSupabaseClient()
  const metaFullName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : ''
  const emailPrefix = user.email ? user.email.split('@')[0]?.trim() : ''
  const derivedName = metaFullName || emailPrefix || 'Student'

  const { error } = await client.from('profiles').upsert(
    {
      id: user.id,
      full_name: derivedName,
    },
    { onConflict: 'id', ignoreDuplicates: true },
  )

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to initialize student profile.'))
  }

  const created = await fetchStudentProfile(user.id)
  if (!created) {
    throw new Error('Student profile could not be loaded after creation.')
  }
  return created
}

export async function updateStudentProfile(
  userId: string,
  input: UpdateStudentProfileInput,
): Promise<StudentProfile> {
  const client = getSupabaseClient()
  const cleanedName = input.fullName.trim()
  if (cleanedName.length < 2) {
    throw new Error('Full name must be at least 2 characters.')
  }

  const { error } = await client
    .from('profiles')
    .update({
      full_name: cleanedName,
      college_id: input.collegeId,
      degree_course_id: input.degreeCourseId,
      branch_id: input.branchId,
      current_semester: input.currentSemester,
      graduation_year: input.graduationYear,
    })
    .eq('id', userId)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update student profile.'))
  }

  const refreshed = await fetchStudentProfile(userId)
  if (!refreshed) {
    throw new Error('Updated profile could not be retrieved.')
  }
  return refreshed
}
