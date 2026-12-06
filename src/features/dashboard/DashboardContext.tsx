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
  fetchAcademicEntityRequests,
  reviewAcademicEntityRequest,
  submitAcademicEntityRequest,
  useAcademicHierarchy,
  type ReviewAcademicEntityRequestInput,
  type SubmitAcademicEntityRequestInput,
} from '@/features/hierarchy'
import {
  acceptRequestResponse,
  createMaterialRequest,
  createRequestResponse,
  deleteMaterialRequest,
  deleteStudyMaterial,
  fetchMaterialRequests,
  fetchNotifications,
  fetchStudyMaterials,
  fetchUserMaterialInteractions,
  incrementMaterialDownload,
  markAllNotificationsRead,
  markNotificationRead,
  reportStudyMaterial,
  shareResourceToCommunity,
  toggleCommunityMembership,
  toggleMaterialBookmark,
  toggleMaterialVote,
  unshareResourceFromCommunity,
  updateResourceVisibility,
  uploadStudyMaterial,
  type CreateMaterialRequestInput,
  type MaterialRequestItem,
  type NotificationItem,
  type StudyMaterialItem,
  type UploadStudyMaterialInput,
} from '@/features/materials'
import { isTrustedSupabaseStorageUrl } from '@/lib/security'
import { formatSupabaseError } from '@/lib/supabase'
import type { AcademicEntityRequest, Community } from '@/types/academic'
import type { ResourceVisibilityDb } from '@/types/database'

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
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [entityRequests, setEntityRequests] = useState<AcademicEntityRequest[]>([])
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([])
  const [votedIds, setVotedIds] = useState<string[]>([])
  const [joinedCommunityIds, setJoinedCommunityIds] = useState<string[]>([])
  const [dataLoading, setDataLoading] = useState(Boolean(user))
  const [dataError, setDataError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterialItem | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  const loadWorkspaceData = useCallback(async () => {
    if (!user) {
      setMaterials([])
      setRequests([])
      setNotifications([])
      setEntityRequests([])
      setBookmarkedIds([])
      setVotedIds([])
      setJoinedCommunityIds([])
      setDataLoading(false)
      return
    }

    setDataLoading(true)
    setDataError(null)
    try {
      const [
        loadedMaterials,
        loadedRequests,
        interactions,
        loadedNotifications,
        loadedEntityRequests,
      ] = await Promise.all([
        fetchStudyMaterials(),
        fetchMaterialRequests(),
        fetchUserMaterialInteractions(user.id),
        fetchNotifications(user.id),
        fetchAcademicEntityRequests(
          profile?.role === 'moderator' || profile?.role === 'admin'
            ? undefined
            : user.id,
        ),
      ])

      setMaterials(loadedMaterials)
      setRequests(loadedRequests)
      setBookmarkedIds(interactions.bookmarkedIds)
      setVotedIds(interactions.votedIds)
      setJoinedCommunityIds(interactions.joinedCommunityIds)
      setNotifications(loadedNotifications)
      setEntityRequests(loadedEntityRequests)
    } catch (err) {
      setDataError(
        formatSupabaseError(err, 'Failed to load workspace data from Supabase.'),
      )
    } finally {
      setDataLoading(false)
    }
  }, [profile, user])

  useEffect(() => {
    if (!user) return
    let cancelled = false

    const isModerator = profile?.role === 'moderator' || profile?.role === 'admin'

    Promise.all([
      fetchStudyMaterials(),
      fetchMaterialRequests(),
      fetchUserMaterialInteractions(user.id),
      fetchNotifications(user.id),
      fetchAcademicEntityRequests(isModerator ? undefined : user.id),
    ])
      .then(
        ([
          loadedMaterials,
          loadedRequests,
          interactions,
          loadedNotifications,
          loadedEntityRequests,
        ]) => {
          if (cancelled) return
          setMaterials(loadedMaterials)
          setRequests(loadedRequests)
          setBookmarkedIds(interactions.bookmarkedIds)
          setVotedIds(interactions.votedIds)
          setJoinedCommunityIds(interactions.joinedCommunityIds)
          setNotifications(loadedNotifications)
          setEntityRequests(loadedEntityRequests)
          setDataError(null)
        },
      )
      .catch((err) => {
        if (cancelled) return
        setDataError(
          formatSupabaseError(err, 'Failed to load workspace data from Supabase.'),
        )
      })
      .finally(() => {
        if (!cancelled) {
          setDataLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [profile, user])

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

  const toggleCommunityJoin = useCallback(
    async (community: Community) => {
      if (!user) return
      const currentlyMember = joinedCommunityIds.includes(community.id)
      try {
        const nextState = await toggleCommunityMembership(
          community.id,
          user.id,
          currentlyMember,
        )
        setJoinedCommunityIds((prev) =>
          nextState
            ? prev.includes(community.id)
              ? prev
              : [...prev, community.id]
            : prev.filter((id) => id !== community.id),
        )
        setActionNotice(
          nextState
            ? `Joined "${community.name}". You can now contribute resources across semesters.`
            : `Left "${community.name}".`,
        )
      } catch (err) {
        setActionNotice(
          formatSupabaseError(err, 'Failed to update community membership.'),
        )
      }
    },
    [joinedCommunityIds, user],
  )

  const downloadMaterial = useCallback(async (material: StudyMaterialItem) => {
    if (isTrustedSupabaseStorageUrl(material.publicUrl)) {
      window.open(material.publicUrl, '_blank', 'noopener,noreferrer')
    }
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
        const refreshedRequests = await fetchMaterialRequests()
        setRequests(refreshedRequests)
      }

      setActionNotice(
        `Uploaded "${created.title}" to Supabase Storage and database.`,
      )
      return created
    },
    [user],
  )

  const removeMaterial = useCallback(async (material: StudyMaterialItem) => {
    await deleteStudyMaterial(material.id, material.filePath)
    setMaterials((prev) => prev.filter((m) => m.id !== material.id))
    setBookmarkedIds((prev) => prev.filter((id) => id !== material.id))
    setVotedIds((prev) => prev.filter((id) => id !== material.id))
    setPreviewMaterial((prev) => (prev?.id === material.id ? null : prev))
    setActionNotice(`Deleted "${material.title}".`)
  }, [])

  const changeResourceVisibility = useCallback(
    async (resourceId: string, visibility: ResourceVisibilityDb) => {
      const updated = await updateResourceVisibility(resourceId, visibility)
      setMaterials((prev) =>
        prev.map((m) => (m.id === resourceId ? updated : m)),
      )
      setPreviewMaterial((prev) =>
        prev && prev.id === resourceId ? updated : prev,
      )
      setActionNotice(`Updated visibility of "${updated.title}" to ${visibility}.`)
    },
    [],
  )

  const shareResource = useCallback(
    async (resourceId: string, community: Community) => {
      if (!user) return
      await shareResourceToCommunity(resourceId, community.id, user.id)
      await loadWorkspaceData()
      setActionNotice(`Shared resource with "${community.name}".`)
    },
    [loadWorkspaceData, user],
  )

  const unshareResource = useCallback(
    async (resourceId: string, communityId: string) => {
      await unshareResourceFromCommunity(resourceId, communityId)
      await loadWorkspaceData()
      setActionNotice('Removed resource from community feed.')
    },
    [loadWorkspaceData],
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

  const respondToRequest = useCallback(
    async (input: {
      requestId: string
      resourceId?: string | null
      message?: string
    }) => {
      if (!user) {
        throw new Error('You must be signed in to respond to a request.')
      }
      await createRequestResponse({
        requestId: input.requestId,
        responderId: user.id,
        resourceId: input.resourceId ?? null,
        message: input.message,
      })
      const refreshedRequests = await fetchMaterialRequests()
      setRequests(refreshedRequests)
      setActionNotice('Submitted response to material request.')
    },
    [user],
  )

  const acceptResponse = useCallback(async (responseId: string) => {
    await acceptRequestResponse(responseId)
    const refreshedRequests = await fetchMaterialRequests()
    setRequests(refreshedRequests)
    setActionNotice('Marked response as accepted and fulfilled request.')
  }, [])

  const markNotificationAsRead = useCallback(async (notificationId: string) => {
    await markNotificationRead(notificationId)
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)),
    )
  }, [])

  const markAllAsRead = useCallback(async () => {
    if (!user) return
    await markAllNotificationsRead(user.id)
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
  }, [user])

  const submitReport = useCallback(
    async (resourceId: string, reason: string) => {
      if (!user) {
        throw new Error('Sign in required to submit a report.')
      }
      await reportStudyMaterial({
        resourceId,
        reporterId: user.id,
        reason,
      })
      setActionNotice('Thank you — your report has been saved for review.')
    },
    [user],
  )

  const proposeAcademicEntity = useCallback(
    async (
      input: Omit<SubmitAcademicEntityRequestInput, 'requesterId'>,
    ): Promise<AcademicEntityRequest> => {
      if (!user) {
        throw new Error('You must be signed in to submit an academic proposal.')
      }
      const created = await submitAcademicEntityRequest({
        ...input,
        requesterId: user.id,
      })
      setEntityRequests((prev) => [created, ...prev])
      setActionNotice(
        `Submitted ${created.entityType.replace('_', ' ')} request for moderator review.`,
      )
      return created
    },
    [user],
  )

  const reviewEntityProposal = useCallback(
    async (
      input: ReviewAcademicEntityRequestInput,
    ): Promise<AcademicEntityRequest> => {
      const reviewed = await reviewAcademicEntityRequest(input)
      setEntityRequests((prev) =>
        prev.map((item) => (item.id === reviewed.id ? reviewed : item)),
      )
      if (reviewed.status === 'approved') {
        await reloadHierarchy()
      }
      setActionNotice(`Academic request ${reviewed.status}.`)
      return reviewed
    },
    [reloadHierarchy],
  )

  const value = useMemo<DashboardContextValue>(
    () => ({
      profile,
      catalog,
      materials,
      requests,
      notifications,
      entityRequests,
      bookmarkedIds,
      votedIds,
      joinedCommunityIds,
      loading: hierarchyLoading || dataLoading,
      error: hierarchyError || dataError,
      searchQuery,
      setSearchQuery,
      previewMaterial,
      openPreview,
      closePreview,
      toggleBookmark,
      toggleVote,
      toggleCommunityJoin,
      downloadMaterial,
      uploadMaterial,
      removeMaterial,
      changeResourceVisibility,
      shareResource,
      unshareResource,
      submitRequest,
      removeRequest,
      respondToRequest,
      acceptResponse,
      markNotificationAsRead,
      markAllAsRead,
      submitReport,
      proposeAcademicEntity,
      reviewEntityProposal,
      reloadWorkspace,
      actionNotice,
      dismissNotice,
    }),
    [
      acceptResponse,
      actionNotice,
      bookmarkedIds,
      catalog,
      changeResourceVisibility,
      closePreview,
      dataError,
      dataLoading,
      dismissNotice,
      downloadMaterial,
      entityRequests,
      hierarchyError,
      hierarchyLoading,
      joinedCommunityIds,
      markAllAsRead,
      markNotificationAsRead,
      materials,
      notifications,
      openPreview,
      previewMaterial,
      profile,
      proposeAcademicEntity,
      reloadWorkspace,
      removeMaterial,
      removeRequest,
      requests,
      respondToRequest,
      reviewEntityProposal,
      searchQuery,
      shareResource,
      submitReport,
      submitRequest,
      toggleBookmark,
      toggleCommunityJoin,
      toggleVote,
      unshareResource,
      uploadMaterial,
      votedIds,
    ],
  )

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}
