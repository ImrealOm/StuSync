import { createContext, useContext } from 'react'
import type { EnsureUnitInput, HierarchyCatalog } from '@/features/hierarchy'
import type {
  CreateMaterialRequestInput,
  MaterialRequestItem,
  StudyMaterialItem,
  UploadStudyMaterialInput,
} from '@/features/materials'
import type { StudentProfile } from '@/features/profile'
import type { Unit } from '@/types/academic'

export interface DashboardContextValue {
  profile: StudentProfile | null
  catalog: HierarchyCatalog
  materials: readonly StudyMaterialItem[]
  requests: readonly MaterialRequestItem[]
  bookmarkedIds: readonly string[]
  votedIds: readonly string[]
  loading: boolean
  error: string | null
  searchQuery: string
  setSearchQuery: (query: string) => void
  previewMaterial: StudyMaterialItem | null
  openPreview: (material: StudyMaterialItem) => void
  closePreview: () => void
  toggleBookmark: (material: StudyMaterialItem) => Promise<void>
  toggleVote: (material: StudyMaterialItem) => Promise<void>
  downloadMaterial: (material: StudyMaterialItem) => Promise<void>
  uploadMaterial: (
    input: Omit<UploadStudyMaterialInput, 'uploaderId'>,
  ) => Promise<StudyMaterialItem>
  removeMaterial: (material: StudyMaterialItem) => Promise<void>
  submitRequest: (
    input: Omit<CreateMaterialRequestInput, 'requesterId'>,
  ) => Promise<MaterialRequestItem>
  removeRequest: (requestId: string) => Promise<void>
  submitReport: (materialId: string, reason: string) => Promise<void>
  createUnit: (input: EnsureUnitInput) => Promise<Unit>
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
