import type {
  AcademicEntityTypeDb,
  CommunityVisibilityDb,
  Json,
} from '@/types/database'

/**
 * Domain types for StuSync's normalized database-driven academic hierarchy:
 * College -> Course -> Branch -> Semester -> Curriculum Subject -> Unit -> Resource.
 */

export interface College {
  id: string
  name: string
  shortCode: string
  slug: string
  city: string | null
  state: string | null
  website: string | null
  isDemo: boolean
  createdAt: string
}

export interface Course {
  id: string
  collegeId: string
  name: string
  shortCode: string
  degreeLevel: string
  durationSemesters: number
  isDemo: boolean
  createdAt: string
}

export interface Branch {
  id: string
  courseId: string
  name: string
  shortCode: string
  description: string | null
  isDemo: boolean
  createdAt: string
}

export interface Semester {
  id: string
  branchId: string
  semesterNumber: number
  label: string
  isDemo: boolean
  createdAt: string
}

export interface Subject {
  id: string
  code: string
  name: string
  description: string | null
  credits: number | null
  isDemo: boolean
  createdAt: string
}

export interface CurriculumSubject {
  id: string
  semesterId: string
  subjectId: string
  credits: number | null
  isElective: boolean
  displayOrder: number
  isDemo: boolean
  subjectCode: string
  subjectName: string
  subjectDescription: string | null
  createdAt: string
}

export interface Unit {
  id: string
  subjectId: string
  unitNumber: number
  title: string
  description: string | null
  isDemo: boolean
  createdAt: string
}

export interface ResourceCategory {
  id: string
  slug: string
  name: string
  description: string | null
  displayOrder: number
}

export interface Community {
  id: string
  collegeId: string
  courseId: string | null
  branchId: string | null
  semesterId: string | null
  name: string
  slug: string
  description: string | null
  visibility: CommunityVisibilityDb
  isDemo: boolean
  createdAt: string
}

export interface AcademicEntityRequest {
  id: string
  requesterId: string
  entityType: AcademicEntityTypeDb
  parentId: string | null
  proposedData: Json
  reason: string | null
  status: 'pending' | 'approved' | 'rejected'
  reviewedBy: string | null
  reviewNotes: string | null
  reviewedAt: string | null
  createdAt: string
}
