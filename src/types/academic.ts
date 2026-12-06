/**
 * Domain types for StuSync's database-driven academic hierarchy:
 * College -> Degree Course -> Branch -> Semester -> Subject -> Unit -> Study Material.
 *
 * Adding new institutions, courses, branches, semesters, or subjects happens
 * in PostgreSQL (Supabase) without modifying frontend code.
 */

export const MATERIAL_CATEGORIES = [
  'notes',
  'pyq',
  'assignment',
  'lab_manual',
  'reference',
] as const

export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number]

export interface College {
  id: string
  name: string
  shortCode: string
  city: string | null
  state: string | null
  createdAt: string
}

export interface DegreeCourse {
  id: string
  collegeId: string
  name: string
  shortCode: string
  durationSemesters: number
  createdAt: string
}

export interface Branch {
  id: string
  degreeCourseId: string
  name: string
  shortCode: string
  createdAt: string
}

export interface Semester {
  id: string
  branchId: string
  semesterNumber: number
  label: string
  createdAt: string
}

export interface Subject {
  id: string
  semesterId: string
  code: string
  name: string
  credits: number | null
  createdAt: string
}

export interface Unit {
  id: string
  subjectId: string
  unitNumber: number
  title: string
  description: string | null
  createdAt: string
}

export interface StudyMaterial {
  id: string
  unitId: string
  uploaderId: string
  title: string
  description: string | null
  category: MaterialCategory
  filePath: string
  fileName: string
  fileSizeBytes: number
  mimeType: string
  academicYear: string | null
  downloadCount: number
  upvoteCount: number
  createdAt: string
}

export interface StudentContributor {
  id: string
  fullName: string
  collegeId: string | null
  branchId: string | null
  graduationYear: number | null
  avatarUrl: string | null
  createdAt: string
}
