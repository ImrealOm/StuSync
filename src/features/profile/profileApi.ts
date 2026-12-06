import type { User } from '@supabase/supabase-js'
import { formatSupabaseError, getSupabaseClient } from '@/lib/supabase'
import type { ProfileRoleDb } from '@/types/database'

export interface StudentProfile {
  id: string
  fullName: string
  collegeId: string | null
  collegeName: string | null
  collegeShortCode: string | null
  courseId: string | null
  courseName: string | null
  courseShortCode: string | null
  branchId: string | null
  branchName: string | null
  branchShortCode: string | null
  semesterId: string | null
  semesterLabel: string | null
  currentSemester: number | null
  graduationYear: number | null
  avatarUrl: string | null
  bio: string | null
  role: ProfileRoleDb
  createdAt: string
  updatedAt: string
}

export interface UpdateStudentProfileInput {
  fullName: string
  collegeId: string | null
  courseId: string | null
  branchId: string | null
  semesterId: string | null
  currentSemester: number | null
  graduationYear: number | null
  bio?: string | null
}

const PROFILE_SELECT = `
  id,
  full_name,
  college_id,
  course_id,
  branch_id,
  semester_id,
  current_semester,
  graduation_year,
  avatar_url,
  bio,
  role,
  created_at,
  updated_at,
  college:colleges!profiles_college_id_fkey ( name, short_code ),
  course:courses!profiles_course_id_fkey ( name, short_code ),
  branch:branches!profiles_branch_id_fkey ( name, short_code ),
  semester:semesters!profiles_semester_id_fkey ( label )
`

interface ProfileQueryRow {
  id: string
  full_name: string
  college_id: string | null
  course_id: string | null
  branch_id: string | null
  semester_id: string | null
  current_semester: number | null
  graduation_year: number | null
  avatar_url: string | null
  bio: string | null
  role: string
  created_at: string
  updated_at: string
  college: { name: string; short_code: string } | null
  course: { name: string; short_code: string } | null
  branch: { name: string; short_code: string } | null
  semester: { label: string } | null
}

function normalizeRole(role: string): ProfileRoleDb {
  if (role === 'moderator' || role === 'admin') return role
  return 'student'
}

function mapProfileRow(row: ProfileQueryRow): StudentProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    collegeId: row.college_id,
    collegeName: row.college?.name ?? null,
    collegeShortCode: row.college?.short_code ?? null,
    courseId: row.course_id,
    courseName: row.course?.name ?? null,
    courseShortCode: row.course?.short_code ?? null,
    branchId: row.branch_id,
    branchName: row.branch?.name ?? null,
    branchShortCode: row.branch?.short_code ?? null,
    semesterId: row.semester_id,
    semesterLabel: row.semester?.label ?? null,
    currentSemester: row.current_semester,
    graduationYear: row.graduation_year,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    role: normalizeRole(row.role),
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

function extractOAuthProfileMetadata(user: User): {
  fullName: string
  avatarUrl: string | null
} {
  const meta = user.user_metadata ?? {}
  const pickString = (key: string): string =>
    typeof meta[key] === 'string' ? meta[key].trim() : ''

  const combinedGivenFamily = [pickString('given_name'), pickString('family_name')]
    .filter(Boolean)
    .join(' ')
  const emailPrefix = user.email ? user.email.split('@')[0]?.trim() || '' : ''

  const rawFullName =
    pickString('full_name') ||
    pickString('name') ||
    combinedGivenFamily ||
    emailPrefix ||
    'Student'
  const fullName = rawFullName.slice(0, 120).trim() || 'Student'

  const rawAvatar = pickString('avatar_url') || pickString('picture')
  const avatarUrl = /^https:\/\//i.test(rawAvatar) ? rawAvatar : null

  return { fullName, avatarUrl }
}

export async function ensureStudentProfile(user: User): Promise<StudentProfile> {
  const existing = await fetchStudentProfile(user.id)
  const { fullName, avatarUrl } = extractOAuthProfileMetadata(user)

  if (existing) {
    if (!existing.avatarUrl && avatarUrl) {
      const client = getSupabaseClient()
      const { error: avatarError } = await client
        .from('profiles')
        .update({ avatar_url: avatarUrl })
        .eq('id', user.id)
        .is('avatar_url', null)

      if (!avatarError) {
        return { ...existing, avatarUrl }
      }
    }
    return existing
  }

  const client = getSupabaseClient()

  const { error } = await client.from('profiles').upsert(
    {
      id: user.id,
      full_name: fullName,
      avatar_url: avatarUrl,
      role: 'student',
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

export function isProfileCompleted(profile: StudentProfile | null): boolean {
  return Boolean(
    profile &&
      profile.collegeId &&
      profile.courseId &&
      profile.branchId &&
      (profile.semesterId || profile.currentSemester),
  )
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

  // Never include `role` in student updates — protected by both RLS and DB trigger
  const { error } = await client
    .from('profiles')
    .update({
      full_name: cleanedName,
      college_id: input.collegeId,
      course_id: input.courseId,
      branch_id: input.branchId,
      semester_id: input.semesterId,
      current_semester: input.currentSemester,
      graduation_year: input.graduationYear,
      bio: input.bio?.trim() || null,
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
