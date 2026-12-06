import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/features/auth'
import {
  DashboardContext,
  type DashboardContextValue,
} from '@/features/dashboard/dashboard-store'
import {
  ensureUnit,
  useAcademicHierarchy,
  type EnsureUnitInput,
} from '@/features/hierarchy'
import {
  createMaterialRequest,
  deleteMaterialRequest,
  deleteStudyMaterial,
  fetchMaterialRequests,
  fetchStudyMaterials,
  fetchUserMaterialInteractions,
  incrementMaterialDownload,
  reportStudyMaterial,
  toggleMaterialBookmark,
  toggleMaterialVote,
  uploadStudyMaterial,
  type CreateMaterialRequestInput,
  type MaterialRequestItem,
  type StudyMaterialItem,
  type UploadStudyMaterialInput,
} from '@/features/materials'
import { formatSupabaseError } from '@/lib/supabase'
import type { Unit } from '@/types/academic'

export function DashboardProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const {
    catalog,
    loading: hierarchyLoading,
    error: hierarchyError,
    reload: reloadHierarchy,
  } = useAcademicHierarchy()

  const [materials, setMaterials] = useState<StudyMaterialItem[]>([])
  const [requests, setRequests] = useState<MaterialRequestItem[]>([])
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([])
  const [votedIds, setVotedIds] = useState<string[]>([])
  const [dataLoading, setDataLoading] = useState(Boolean(user))
  const [dataError, setDataError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterialItem | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  const loadWorkspaceData = useCallback(async () => {
    if (!user) {
      setMaterials([])
      setRequests([])
      setBookmarkedIds([])
      setVotedIds([])
      setDataLoading(false)
      return
    }

    setDataLoading(true)
    setDataError(null)
    try {
      const [loadedMaterials, loadedRequests, interactions] = await Promise.all([
        fetchStudyMaterials(),
        fetchMaterialRequests(),
        fetchUserMaterialInteractions(user.id),
      ])

      setMaterials(loadedMaterials)
      setRequests(loadedRequests)
      setBookmarkedIds(interactions.bookmarkedIds)
      setVotedIds(interactions.votedIds)
    } catch (err) {
      setDataError(formatSupabaseError(err, 'Failed to load workspace data from Supabase.'))
    } finally {
      setDataLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    let cancelled = false

    Promise.all([
      fetchStudyMaterials(),
      fetchMaterialRequests(),
      fetchUserMaterialInteractions(user.id),
    ])
      .then(([loadedMaterials, loadedRequests, interactions]) => {
        if (cancelled) return
        setMaterials(loadedMaterials)
        setRequests(loadedRequests)
        setBookmarkedIds(interactions.bookmarkedIds)
        setVotedIds(interactions.votedIds)
        setDataError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setDataError(formatSupabaseError(err, 'Failed to load workspace data from Supabase.'))
      })
      .finally(() => {
        if (!cancelled) {
          setDataLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [user])

  const reloadWorkspace = useCallback(async () => {
    await Promise.all([reloadHierarchy(), loadWorkspaceData()])
  }, [loadWorkspaceData, reloadHierarchy])

  const openPreview = useCallback((material: StudyMaterialItem) => {
    setPreviewMaterial(material)
  }, [])

  const closePreview = useCallback(() => {
    setPreviewMaterial(null)
  }, [])

  const dismissNotice = useCallback(() => {
    setActionNotice(null)
  }, [])

  const toggleBookmark = useCallback(
    async (material: StudyMaterialItem) => {
      if (!user) return
      const currentlyBookmarked = bookmarkedIds.includes(material.id)
      try {
        const nextState = await toggleMaterialBookmark(
          material.id,
          user.id,
          currentlyBookmarked,
        )
        setBookmarkedIds((prev) =>
          nextState
            ? prev.includes(material.id)
              ? prev
              : [...prev, material.id]
            : prev.filter((id) => id !== material.id),
        )
        setActionNotice(
          nextState
            ? `Saved "${material.title}" to your bookmarks.`
            : `Removed "${material.title}" from bookmarks.`,
        )
      } catch (err) {
        setActionNotice(formatSupabaseError(err, 'Failed to update bookmark.'))
      }
    },
    [bookmarkedIds, user],
  )

  const toggleVote = useCallback(
    async (material: StudyMaterialItem) => {
      if (!user) return
      const currentlyVoted = votedIds.includes(material.id)
      try {
        const nextState = await toggleMaterialVote(
          material.id,
          user.id,
          currentlyVoted,
        )
        setVotedIds((prev) =>
          nextState
            ? prev.includes(material.id)
              ? prev
              : [...prev, material.id]
            : prev.filter((id) => id !== material.id),
        )
        const delta = nextState ? 1 : -1
        setMaterials((prev) =>
          prev.map((m) =>
            m.id === material.id
              ? { ...m, upvoteCount: Math.max(0, m.upvoteCount + delta) }
              : m,
          ),
        )
        setPreviewMaterial((prev) =>
          prev && prev.id === material.id
            ? { ...prev, upvoteCount: Math.max(0, prev.upvoteCount + delta) }
            : prev,
        )
      } catch (err) {
        setActionNotice(formatSupabaseError(err, 'Failed to update upvote.'))
      }
    },
    [user, votedIds],
  )

  const downloadMaterial = useCallback(async (material: StudyMaterialItem) => {
    window.open(material.publicUrl, '_blank', 'noopener,noreferrer')
    try {
      await incrementMaterialDownload(material.id)
      setMaterials((prev) =>
        prev.map((m) =>
          m.id === material.id ? { ...m, downloadCount: m.downloadCount + 1 } : m,
        ),
      )
      setPreviewMaterial((prev) =>
        prev && prev.id === material.id
          ? { ...prev, downloadCount: prev.downloadCount + 1 }
          : prev,
      )
    } catch {
      // File already opened in a new tab; telemetry update is non-blocking.
    }
  }, [])

  const uploadMaterial = useCallback(
    async (
      input: Omit<UploadStudyMaterialInput, 'uploaderId'>,
    ): Promise<StudyMaterialItem> => {
      if (!user) {
        throw new Error('You must be signed in to upload study materials.')
      }

      const created = await uploadStudyMaterial({
        ...input,
        uploaderId: user.id,
      })

      setMaterials((prev) => [created, ...prev])

      if (input.fulfillRequestId) {
        setRequests((prev) =>
          prev.map((req) =>
            req.id === input.fulfillRequestId
              ? { ...req, status: 'fulfilled', fulfilledMaterialId: created.id }
              : req,
          ),
        )
      }

      setActionNotice(`Uploaded "${created.title}" to Supabase Storage and database.`)
      return created
    },
    [user],
  )

  const removeMaterial = useCallback(
    async (material: StudyMaterialItem) => {
      await deleteStudyMaterial(material.id, material.filePath)
      setMaterials((prev) => prev.filter((m) => m.id !== material.id))
      setBookmarkedIds((prev) => prev.filter((id) => id !== material.id))
      setVotedIds((prev) => prev.filter((id) => id !== material.id))
      setPreviewMaterial((prev) => (prev?.id === material.id ? null : prev))
      setActionNotice(`Deleted "${material.title}".`)
    },
    [],
  )

  const submitRequest = useCallback(
    async (
      input: Omit<CreateMaterialRequestInput, 'requesterId'>,
    ): Promise<MaterialRequestItem> => {
      if (!user) {
        throw new Error('You must be signed in to post a request.')
      }

      const created = await createMaterialRequest({
        ...input,
        requesterId: user.id,
      })

      setRequests((prev) => [created, ...prev])
      setActionNotice(`Posted material request "${created.title}".`)
      return created
    },
    [user],
  )

  const removeRequest = useCallback(async (requestId: string) => {
    await deleteMaterialRequest(requestId)
    setRequests((prev) => prev.filter((req) => req.id !== requestId))
    setActionNotice('Deleted material request.')
  }, [])

  const submitReport = useCallback(
    async (materialId: string, reason: string) => {
      if (!user) {
        throw new Error('Sign in required to submit a report.')
      }
      await reportStudyMaterial({
        materialId,
        reporterId: user.id,
        reason,
      })
      setActionNotice('Thank you — your report has been saved for review.')
    },
    [user],
  )

  const createUnit = useCallback(
    async (input: EnsureUnitInput): Promise<Unit> => {
      const unit = await ensureUnit(input)
      await reloadHierarchy()
      return unit
    },
    [reloadHierarchy],
  )

  const value = useMemo<DashboardContextValue>(
    () => ({
      profile,
      catalog,
      materials,
      requests,
      bookmarkedIds,
      votedIds,
      loading: hierarchyLoading || dataLoading,
      error: hierarchyError || dataError,
      searchQuery,
      setSearchQuery,
      previewMaterial,
      openPreview,
      closePreview,
      toggleBookmark,
      toggleVote,
      downloadMaterial,
      uploadMaterial,
      removeMaterial,
      submitRequest,
      removeRequest,
      submitReport,
      createUnit,
      reloadWorkspace,
      actionNotice,
      dismissNotice,
    }),
    [
      actionNotice,
      bookmarkedIds,
      catalog,
      closePreview,
      createUnit,
      dataError,
      dataLoading,
      dismissNotice,
      downloadMaterial,
      hierarchyError,
      hierarchyLoading,
      materials,
      openPreview,
      previewMaterial,
      profile,
      reloadWorkspace,
      removeMaterial,
      removeRequest,
      requests,
      searchQuery,
      submitReport,
      submitRequest,
      toggleBookmark,
      toggleVote,
      uploadMaterial,
      votedIds,
    ],
  )

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}
