import { createContext, useContext } from 'react'
import type {
  HierarchyCatalog,
  ReviewAcademicEntityRequestInput,
  SubmitAcademicEntityRequestInput,
} from '@/features/hierarchy'
import type {
  CreateMaterialRequestInput,
  MaterialRequestItem,
  NotificationItem,
  StudyMaterialItem,
  UploadStudyMaterialInput,
} from '@/features/materials'
import type { StudentProfile } from '@/features/profile'
import type { AcademicEntityRequest, Community } from '@/types/academic'
import type { ResourceVisibilityDb } from '@/types/database'

export interface DashboardContextValue {
  profile: StudentProfile | null
  catalog: HierarchyCatalog
  materials: readonly StudyMaterialItem[]
  requests: readonly MaterialRequestItem[]
  notifications: readonly NotificationItem[]
  entityRequests: readonly AcademicEntityRequest[]
  bookmarkedIds: readonly string[]
  votedIds: readonly string[]
  joinedCommunityIds: readonly string[]
  loading: boolean
  error: string | null
  searchQuery: string
  setSearchQuery: (query: string) => void
  previewMaterial: StudyMaterialItem | null
  openPreview: (material: StudyMaterialItem) => void
  closePreview: () => void
  toggleBookmark: (material: StudyMaterialItem) => Promise<void>
  toggleVote: (material: StudyMaterialItem) => Promise<void>
  toggleCommunityJoin: (community: Community) => Promise<void>
  downloadMaterial: (material: StudyMaterialItem) => Promise<void>
  uploadMaterial: (
    input: Omit<UploadStudyMaterialInput, 'uploaderId'>,
  ) => Promise<StudyMaterialItem>
  removeMaterial: (material: StudyMaterialItem) => Promise<void>
  changeResourceVisibility: (
    resourceId: string,
    visibility: ResourceVisibilityDb,
  ) => Promise<void>
  shareResource: (resourceId: string, community: Community) => Promise<void>
  unshareResource: (resourceId: string, communityId: string) => Promise<void>
  submitRequest: (
    input: Omit<CreateMaterialRequestInput, 'requesterId'>,
  ) => Promise<MaterialRequestItem>
  removeRequest: (requestId: string) => Promise<void>
  respondToRequest: (input: {
    requestId: string
    resourceId?: string | null
    message?: string
  }) => Promise<void>
  acceptResponse: (responseId: string) => Promise<void>
  markNotificationAsRead: (notificationId: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  submitReport: (resourceId: string, reason: string) => Promise<void>
  proposeAcademicEntity: (
    input: Omit<SubmitAcademicEntityRequestInput, 'requesterId'>,
  ) => Promise<AcademicEntityRequest>
  reviewEntityProposal: (
    input: ReviewAcademicEntityRequestInput,
  ) => Promise<AcademicEntityRequest>
  reloadWorkspace: () => Promise<void>
  actionNotice: string | null
  dismissNotice: () => void
}

export const DashboardContext = createContext<DashboardContextValue | null>(null)

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext)
  if (!ctx) {
    throw new Error('useDashboard must be used within a DashboardProvider.')
  }
  return ctx
}
