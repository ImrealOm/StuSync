import { env } from '@/config/env'
import { isTrustedSupabaseStorageUrl, verifyFileMagicBytes } from '@/lib/security'
import { formatSupabaseError, getSupabaseClient } from '@/lib/supabase'
import type {
  CommunityVisibilityDb,
  RequestStatusDb,
  ResourceVisibilityDb,
} from '@/types/database'

export type MaterialFileExtensionLabel = 'PDF' | 'DOCX' | 'PPTX' | 'PNG' | 'JPG' | 'FILE'

export const ALLOWED_MATERIAL_MIME_TYPES: ReadonlySet<string> = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
])

const EXTENSION_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}

const RESOURCE_VISIBILITIES = new Set<ResourceVisibilityDb>([
  'public',
  'community',
  'private',
])

const COMMUNITY_VISIBILITIES = new Set<CommunityVisibilityDb>([
  'public',
  'campus',
  'members_only',
])

function normalizeResourceVisibility(value: string): ResourceVisibilityDb {
  return RESOURCE_VISIBILITIES.has(value as ResourceVisibilityDb)
    ? (value as ResourceVisibilityDb)
    : 'public'
}

function normalizeCommunityVisibility(value: string): CommunityVisibilityDb {
  return COMMUNITY_VISIBILITIES.has(value as CommunityVisibilityDb)
    ? (value as CommunityVisibilityDb)
    : 'public'
}

export function getFileExtensionLabel(
  mimeType: string,
  fileName: string,
): MaterialFileExtensionLabel {
  const lowerMime = mimeType.toLowerCase()
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''

  if (lowerMime === 'application/pdf' || ext === 'pdf') return 'PDF'
  if (
    lowerMime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === 'docx'
  ) {
    return 'DOCX'
  }
  if (
    lowerMime ===
      'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
    ext === 'pptx'
  ) {
    return 'PPTX'
  }
  if (lowerMime === 'image/png' || ext === 'png') return 'PNG'
  if (lowerMime === 'image/jpeg' || ext === 'jpg' || ext === 'jpeg') return 'JPG'
  return 'FILE'
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
}

export interface SharedCommunityRef {
  id: string
  name: string
  slug: string
  visibility: CommunityVisibilityDb
}

export interface StudyMaterialItem {
  id: string
  curriculumSubjectId: string
  unitId: string | null
  categoryId: string
  categorySlug: string
  categoryLabel: string
  uploaderId: string
  uploaderName: string
  title: string
  description: string | null
  visibility: ResourceVisibilityDb
  academicYear: string | null
  downloadCount: number
  upvoteCount: number
  createdAt: string
  uploadDateLabel: string
  fileId: string | null
  storageBucket: string
  filePath: string
  fileName: string
  fileSizeBytes: number
  fileSizeLabel: string
  mimeType: string
  fileExtensionLabel: MaterialFileExtensionLabel
  publicUrl: string
  unitNumber: number | null
  unitTitle: string | null
  subjectId: string | null
  subjectCode: string
  subjectName: string
  semesterId: string | null
  semesterNumber: number | null
  semesterLabel: string | null
  branchId: string | null
  branchName: string | null
  branchShortCode: string | null
  courseId: string | null
  courseName: string | null
  courseShortCode: string | null
  collegeId: string | null
  collegeName: string | null
  collegeShortCode: string | null
  communities: SharedCommunityRef[]
}

export interface RequestResponseItem {
  id: string
  requestId: string
  responderId: string
  responderName: string
  resourceId: string | null
  resourceTitle: string | null
  message: string | null
  status: 'submitted' | 'accepted' | 'declined'
  createdAt: string
  postedDateLabel: string
}

export interface MaterialRequestItem {
  id: string
  subjectId: string | null
  curriculumSubjectId: string | null
  subjectCode: string
  subjectName: string
  unitId: string | null
  unitNumber: number | null
  unitTitle: string | null
  communityId: string | null
  communityName: string | null
  requesterId: string
  requesterName: string
  title: string
  details: string | null
  categoryId: string
  categorySlug: string
  categoryLabel: string
  status: RequestStatusDb
  fulfilledResourceId: string | null
  createdAt: string
  postedDateLabel: string
  responses: RequestResponseItem[]
}

export interface NotificationItem {
  id: string
  userId: string
  actorId: string | null
  type: string
  title: string
  body: string | null
  linkPath: string | null
  isRead: boolean
  createdAt: string
  dateLabel: string
}

const RESOURCE_SELECT = `
  id,
  curriculum_subject_id,
  unit_id,
  category_id,
  uploader_id,
  title,
  description,
  academic_year,
  visibility,
  download_count,
  upvote_count,
  created_at,
  uploader:profiles!resources_uploader_id_fkey ( id, full_name ),
  category:resource_categories!resources_category_id_fkey ( id, slug, name ),
  unit:units!resources_unit_id_fkey ( id, unit_number, title ),
  curriculum_subject:curriculum_subjects!resources_curriculum_subject_id_fkey (
    id,
    semester_id,
    subject:subjects!curriculum_subjects_subject_id_fkey ( id, code, name ),
    semester:semesters!curriculum_subjects_semester_id_fkey (
      id,
      semester_number,
      label,
      branch:branches!semesters_branch_id_fkey (
        id,
        name,
        short_code,
        course:courses!branches_course_id_fkey (
          id,
          name,
          short_code,
          college:colleges!courses_college_id_fkey (
            id,
            name,
            short_code
          )
        )
      )
    )
  ),
  resource_files!resource_files_resource_id_fkey (
    id,
    storage_bucket,
    file_path,
    file_name,
    file_size_bytes,
    mime_type,
    is_primary
  ),
  community_resources!community_resources_resource_id_fkey (
    id,
    community_id,
    community:communities!community_resources_community_id_fkey (
      id,
      name,
      slug,
      visibility
    )
  )
`

interface ResourceQueryRow {
  id: string
  curriculum_subject_id: string
  unit_id: string | null
  category_id: string
  uploader_id: string
  title: string
  description: string | null
  academic_year: string | null
  visibility: string
  download_count: number
  upvote_count: number
  created_at: string
  uploader: { id: string; full_name: string } | null
  category: { id: string; slug: string; name: string } | null
  unit: { id: string; unit_number: number; title: string } | null
  curriculum_subject: {
    id: string
    semester_id: string
    subject: { id: string; code: string; name: string } | null
    semester: {
      id: string
      semester_number: number
      label: string
      branch: {
        id: string
        name: string
        short_code: string
        course: {
          id: string
          name: string
          short_code: string
          college: {
            id: string
            name: string
            short_code: string
          } | null
        } | null
      } | null
    } | null
  } | null
  resource_files: Array<{
    id: string
    storage_bucket: string
    file_path: string
    file_name: string
    file_size_bytes: number
    mime_type: string
    is_primary: boolean
  }> | null
  community_resources: Array<{
    id: string
    community_id: string
    community: {
      id: string
      name: string
      slug: string
      visibility: string
    } | null
  }> | null
}

export function getMaterialPublicUrl(
  filePath: string,
  bucket = env.storageBucket,
): string {
  if (!filePath) return ''
  const client = getSupabaseClient()
  const { data } = client.storage.from(bucket).getPublicUrl(filePath)
  return isTrustedSupabaseStorageUrl(data.publicUrl) ? data.publicUrl : ''
}

const SIGNED_URL_TTL_SECONDS = 3600

async function resolveSignedUrlForPath(
  filePath: string,
  bucket = env.storageBucket,
): Promise<string> {
  if (!filePath) return ''
  const client = getSupabaseClient()
  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(filePath, SIGNED_URL_TTL_SECONDS)

  if (!error && data?.signedUrl && isTrustedSupabaseStorageUrl(data.signedUrl)) {
    return data.signedUrl
  }
  return ''
}

async function attachSignedUrls(
  items: StudyMaterialItem[],
): Promise<StudyMaterialItem[]> {
  if (items.length === 0) return items

  const client = getSupabaseClient()
  const pathsByBucket = new Map<string, string[]>()

  for (const item of items) {
    if (!item.filePath) continue
    const list = pathsByBucket.get(item.storageBucket) ?? []
    if (!list.includes(item.filePath)) {
      list.push(item.filePath)
      pathsByBucket.set(item.storageBucket, list)
    }
  }

  const resolvedMap = new Map<string, string>()

  await Promise.all(
    Array.from(pathsByBucket.entries()).map(async ([bucket, paths]) => {
      if (paths.length === 0) return
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS)

      if (error || !data) return
      for (const entry of data) {
        if (
          entry.path &&
          entry.signedUrl &&
          isTrustedSupabaseStorageUrl(entry.signedUrl)
        ) {
          resolvedMap.set(`${bucket}:${entry.path}`, entry.signedUrl)
        }
      }
    }),
  )

  return items.map((item) => {
    if (!item.filePath) {
      return { ...item, publicUrl: '' }
    }
    const signed = resolvedMap.get(`${item.storageBucket}:${item.filePath}`) ?? ''
    return {
      ...item,
      publicUrl: signed,
    }
  })
}

function mapResourceRow(row: ResourceQueryRow): StudyMaterialItem {
  const cs = row.curriculum_subject ?? null
  const subject = cs?.subject ?? null
  const semester = cs?.semester ?? null
  const branch = semester?.branch ?? null
  const course = branch?.course ?? null
  const college = course?.college ?? null

  const primaryFile =
    row.resource_files?.find((item) => item.is_primary) ??
    row.resource_files?.[0] ??
    null

  const storageBucket = primaryFile?.storage_bucket ?? env.storageBucket
  const filePath = primaryFile?.file_path ?? ''
  const fileName = primaryFile?.file_name ?? 'Study_Resource.pdf'
  const fileSizeBytes = primaryFile?.file_size_bytes ?? 0
  const mimeType = primaryFile?.mime_type ?? 'application/pdf'

  const communities: SharedCommunityRef[] = (row.community_resources ?? [])
    .map((cr) => cr.community)
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      visibility: normalizeCommunityVisibility(c.visibility),
    }))

  return {
    id: row.id,
    curriculumSubjectId: row.curriculum_subject_id,
    unitId: row.unit_id,
    categoryId: row.category_id,
    categorySlug: row.category?.slug ?? 'other',
    categoryLabel: row.category?.name ?? 'Other',
    uploaderId: row.uploader_id,
    uploaderName: row.uploader?.full_name ?? 'Student Contributor',
    title: row.title,
    description: row.description,
    visibility: normalizeResourceVisibility(row.visibility),
    academicYear: row.academic_year,
    downloadCount: row.download_count,
    upvoteCount: row.upvote_count,
    createdAt: row.created_at,
    uploadDateLabel: formatShortDate(row.created_at),
    fileId: primaryFile?.id ?? null,
    storageBucket,
    filePath,
    fileName,
    fileSizeBytes,
    fileSizeLabel: formatFileSize(fileSizeBytes),
    mimeType,
    fileExtensionLabel: getFileExtensionLabel(mimeType, fileName),
    publicUrl: getMaterialPublicUrl(filePath, storageBucket),
    unitNumber: row.unit?.unit_number ?? null,
    unitTitle: row.unit?.title ?? null,
    subjectId: subject?.id ?? null,
    subjectCode: subject?.code ?? 'SUB',
    subjectName: subject?.name ?? 'Subject',
    semesterId: semester?.id ?? cs?.semester_id ?? null,
    semesterNumber: semester?.semester_number ?? null,
    semesterLabel: semester?.label ?? null,
    branchId: branch?.id ?? null,
    branchName: branch?.name ?? null,
    branchShortCode: branch?.short_code ?? null,
    courseId: course?.id ?? null,
    courseName: course?.name ?? null,
    courseShortCode: course?.short_code ?? null,
    collegeId: college?.id ?? null,
    collegeName: college?.name ?? null,
    collegeShortCode: college?.short_code ?? null,
    communities,
  }
}

export async function fetchStudyMaterials(filters?: {
  curriculumSubjectId?: string
  unitId?: string
  categoryId?: string
  uploaderId?: string
  limit?: number
}): Promise<StudyMaterialItem[]> {
  const client = getSupabaseClient()
  let query = client
    .from('resources')
    .select(RESOURCE_SELECT)
    .order('created_at', { ascending: false })

  if (filters?.curriculumSubjectId) {
    query = query.eq('curriculum_subject_id', filters.curriculumSubjectId)
  }
  if (filters?.unitId) {
    query = query.eq('unit_id', filters.unitId)
  }
  if (filters?.categoryId) {
    query = query.eq('category_id', filters.categoryId)
  }
  if (filters?.uploaderId) {
    query = query.eq('uploader_id', filters.uploaderId)
  }
  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load study resources.'))
  }

  const items = ((data ?? []) as unknown as ResourceQueryRow[]).map(mapResourceRow)
  return attachSignedUrls(items)
}

function sanitizeStorageFileName(fileName: string): string {
  const normalized = fileName.trim().replace(/\s+/g, '_')
  const cleaned = normalized.replace(/[^a-zA-Z0-9._-]/g, '').replace(/\.{2,}/g, '.')
  return cleaned || 'resource.pdf'
}

export function resolveAllowedMimeType(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const mimeFromExt = EXTENSION_TO_MIME[ext] ?? ''
  if (!mimeFromExt) {
    return ''
  }
  if (file.type && file.type !== mimeFromExt) {
    return ''
  }
  return ALLOWED_MATERIAL_MIME_TYPES.has(mimeFromExt) ? mimeFromExt : ''
}

export function validateUploadFile(
  file: File,
): { valid: true; mimeType: string } | { valid: false; error: string } {
  const maxBytes = env.maxUploadSizeMb * 1024 * 1024
  if (file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' }
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File exceeds the ${env.maxUploadSizeMb} MB limit (${formatFileSize(file.size)} selected).`,
    }
  }

  const mimeType = resolveAllowedMimeType(file)
  if (!mimeType || !ALLOWED_MATERIAL_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      error: 'Unsupported or mismatched file type. Allowed formats: PDF, DOCX, PPTX, PNG, JPG.',
    }
  }

  return { valid: true, mimeType }
}

export async function validateUploadFileSignature(
  file: File,
): Promise<{ valid: true; mimeType: string } | { valid: false; error: string }> {
  const syncResult = validateUploadFile(file)
  if (!syncResult.valid) {
    return syncResult
  }

  const validBytes = await verifyFileMagicBytes(file, syncResult.mimeType)
  if (!validBytes) {
    return {
      valid: false,
      error:
        'File contents do not match its declared extension/MIME type. Upload an uncorrupted PDF, DOCX, PPTX, PNG, or JPG file.',
    }
  }

  return syncResult
}

export interface UploadProgressInfo {
  percent: number
  label: string
}

export interface UploadStudyMaterialInput {
  uploaderId: string
  curriculumSubjectId: string
  unitId?: string | null
  categoryId: string
  title: string
  description?: string
  academicYear?: string
  visibility?: ResourceVisibilityDb
  communityIds?: string[]
  file: File
  fulfillRequestId?: string
  fulfillMessage?: string
  onProgress?: (progress: UploadProgressInfo) => void
}

export async function uploadStudyMaterial(
  input: UploadStudyMaterialInput,
): Promise<StudyMaterialItem> {
  const client = getSupabaseClient()
  input.onProgress?.({ percent: 15, label: 'Verifying file type and signature...' })
  const validation = await validateUploadFileSignature(input.file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const cleanedTitle = input.title.trim()
  if (cleanedTitle.length < 3 || cleanedTitle.length > 200) {
    throw new Error('Title must be between 3 and 200 characters.')
  }

  const cleanedDescription = input.description?.trim() || null
  if (cleanedDescription && cleanedDescription.length > 4000) {
    throw new Error('Description must not exceed 4000 characters.')
  }

  const cleanedAcademicYear = input.academicYear?.trim() || null
  if (cleanedAcademicYear && cleanedAcademicYear.length > 32) {
    throw new Error('Academic year must not exceed 32 characters.')
  }

  const visibility = input.visibility ?? 'public'
  const uniqueCommunityIds = Array.from(
    new Set((input.communityIds ?? []).filter(Boolean)),
  )
  if (visibility === 'community' && uniqueCommunityIds.length === 0) {
    throw new Error(
      'Select at least one community when visibility is set to community.',
    )
  }

  const safeName = sanitizeStorageFileName(input.file.name)
  const objectId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

  // First path segment must match auth.uid() to satisfy storage.objects RLS policy
  const filePath = `${input.uploaderId}/${input.curriculumSubjectId}/${objectId}_${safeName}`

  input.onProgress?.({ percent: 38, label: 'Uploading file to Supabase Storage...' })
  const { error: uploadError } = await client.storage
    .from(env.storageBucket)
    .upload(filePath, input.file, {
      contentType: validation.mimeType,
      upsert: false,
    })

  if (uploadError) {
    throw new Error(
      formatSupabaseError(uploadError, 'Failed to upload file to Supabase Storage.'),
    )
  }

  const rollbackStorage = async () => {
    await client.storage.from(env.storageBucket).remove([filePath])
  }

  input.onProgress?.({ percent: 68, label: 'Saving resource metadata...' })
  const { data: insertedResource, error: resourceError } = await client
    .from('resources')
    .insert({
      curriculum_subject_id: input.curriculumSubjectId,
      unit_id: input.unitId || null,
      category_id: input.categoryId,
      uploader_id: input.uploaderId,
      title: cleanedTitle,
      description: cleanedDescription,
      academic_year: cleanedAcademicYear,
      visibility,
    })
    .select('id')
    .single()

  if (resourceError || !insertedResource) {
    await rollbackStorage()
    throw new Error(
      formatSupabaseError(resourceError, 'Failed to save resource metadata.'),
    )
  }

  const rollbackAll = async () => {
    await client.from('resources').delete().eq('id', insertedResource.id)
    await rollbackStorage()
  }

  input.onProgress?.({ percent: 84, label: 'Linking file & communities...' })
  const { error: fileRecordError } = await client.from('resource_files').insert({
    resource_id: insertedResource.id,
    uploader_id: input.uploaderId,
    storage_bucket: env.storageBucket,
    file_path: filePath,
    file_name: input.file.name,
    file_size_bytes: input.file.size,
    mime_type: validation.mimeType,
    is_primary: true,
  })

  if (fileRecordError) {
    await rollbackAll()
    throw new Error(
      formatSupabaseError(fileRecordError, 'Failed to attach uploaded file record.'),
    )
  }

  if (uniqueCommunityIds.length > 0) {
    const { error: shareError } = await client.from('community_resources').insert(
      uniqueCommunityIds.map((communityId) => ({
        community_id: communityId,
        resource_id: insertedResource.id,
        shared_by: input.uploaderId,
      })),
    )

    if (shareError) {
      await rollbackAll()
      throw new Error(
        formatSupabaseError(
          shareError,
          'Failed to share resource with selected communities.',
        ),
      )
    }
  }

  if (input.fulfillRequestId) {
    await client.from('request_responses').insert({
      request_id: input.fulfillRequestId,
      responder_id: input.uploaderId,
      resource_id: insertedResource.id,
      message:
        input.fulfillMessage?.trim() ||
        'Uploaded study resource in response to your request.',
    })
  }

  const { data: fullRow, error: fetchError } = await client
    .from('resources')
    .select(RESOURCE_SELECT)
    .eq('id', insertedResource.id)
    .single()

  if (fetchError || !fullRow) {
    throw new Error(
      formatSupabaseError(fetchError, 'Uploaded resource could not be reloaded.'),
    )
  }

  const mapped = mapResourceRow(fullRow as unknown as ResourceQueryRow)
  const signedUrl = await resolveSignedUrlForPath(
    mapped.filePath,
    mapped.storageBucket,
  )
  input.onProgress?.({ percent: 100, label: 'Upload complete!' })
  return { ...mapped, publicUrl: signedUrl }
}

export async function deleteStudyMaterial(
  resourceId: string,
  fallbackFilePath?: string | null,
): Promise<void> {
  const client = getSupabaseClient()

  const { data: attachedFiles } = await client
    .from('resource_files')
    .select('storage_bucket, file_path')
    .eq('resource_id', resourceId)

  const { error: deleteError } = await client
    .from('resources')
    .delete()
    .eq('id', resourceId)

  if (deleteError) {
    throw new Error(formatSupabaseError(deleteError, 'Failed to delete study resource.'))
  }

  const pathsByBucket = new Map<string, string[]>()
  for (const file of attachedFiles ?? []) {
    const existing = pathsByBucket.get(file.storage_bucket) ?? []
    existing.push(file.file_path)
    pathsByBucket.set(file.storage_bucket, existing)
  }
  if (pathsByBucket.size === 0 && fallbackFilePath) {
    pathsByBucket.set(env.storageBucket, [fallbackFilePath])
  }

  await Promise.all(
    Array.from(pathsByBucket.entries()).map(([bucket, paths]) =>
      paths.length > 0 ? client.storage.from(bucket).remove(paths) : Promise.resolve(),
    ),
  )
}

export async function updateResourceVisibility(
  resourceId: string,
  visibility: ResourceVisibilityDb,
): Promise<StudyMaterialItem> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('resources')
    .update({ visibility })
    .eq('id', resourceId)
    .select(RESOURCE_SELECT)
    .single()

  if (error || !data) {
    throw new Error(
      formatSupabaseError(error, 'Failed to update resource visibility.'),
    )
  }

  const mapped = mapResourceRow(data as unknown as ResourceQueryRow)
  const signedUrl = await resolveSignedUrlForPath(
    mapped.filePath,
    mapped.storageBucket,
  )
  return { ...mapped, publicUrl: signedUrl }
}

export async function shareResourceToCommunity(
  resourceId: string,
  communityId: string,
  userId: string,
): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client.from('community_resources').insert({
    resource_id: resourceId,
    community_id: communityId,
    shared_by: userId,
  })

  if (error && error.code !== '23505') {
    throw new Error(
      formatSupabaseError(error, 'Failed to share resource with community.'),
    )
  }
}

export async function unshareResourceFromCommunity(
  resourceId: string,
  communityId: string,
): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client
    .from('community_resources')
    .delete()
    .eq('resource_id', resourceId)
    .eq('community_id', communityId)

  if (error) {
    throw new Error(
      formatSupabaseError(error, 'Failed to remove resource from community.'),
    )
  }
}

export async function incrementMaterialDownload(resourceId: string): Promise<void> {
  const client = getSupabaseClient()
  const { data: sessionData } = await client.auth.getSession()
  if (!sessionData.session) {
    return
  }
  const { error } = await client.rpc('increment_resource_download', {
    target_resource_id: resourceId,
  })
  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to record download count.'))
  }
}

export async function fetchUserMaterialInteractions(userId: string): Promise<{
  bookmarkedIds: string[]
  votedIds: string[]
  joinedCommunityIds: string[]
}> {
  const client = getSupabaseClient()

  const [bookmarksRes, votesRes, membershipsRes] = await Promise.all([
    client.from('bookmarks').select('resource_id').eq('user_id', userId),
    client.from('resource_upvotes').select('resource_id').eq('user_id', userId),
    client.from('community_members').select('community_id').eq('user_id', userId),
  ])

  if (bookmarksRes.error) {
    throw new Error(formatSupabaseError(bookmarksRes.error, 'Failed to load bookmarks.'))
  }
  if (votesRes.error) {
    throw new Error(formatSupabaseError(votesRes.error, 'Failed to load upvotes.'))
  }
  if (membershipsRes.error) {
    throw new Error(
      formatSupabaseError(membershipsRes.error, 'Failed to load community memberships.'),
    )
  }

  return {
    bookmarkedIds: (bookmarksRes.data ?? []).map((row) => row.resource_id),
    votedIds: (votesRes.data ?? []).map((row) => row.resource_id),
    joinedCommunityIds: (membershipsRes.data ?? []).map((row) => row.community_id),
  }
}

export async function toggleMaterialBookmark(
  resourceId: string,
  userId: string,
  currentlyBookmarked: boolean,
): Promise<boolean> {
  const client = getSupabaseClient()

  if (currentlyBookmarked) {
    const { error } = await client
      .from('bookmarks')
      .delete()
      .eq('resource_id', resourceId)
      .eq('user_id', userId)
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to remove bookmark.'))
    }
    return false
  }

  const { error } = await client.from('bookmarks').insert({
    resource_id: resourceId,
    user_id: userId,
  })
  if (error && error.code !== '23505') {
    throw new Error(formatSupabaseError(error, 'Failed to save bookmark.'))
  }
  return true
}

export async function toggleMaterialVote(
  resourceId: string,
  userId: string,
  currentlyVoted: boolean,
): Promise<boolean> {
  const client = getSupabaseClient()

  if (currentlyVoted) {
    const { error } = await client
      .from('resource_upvotes')
      .delete()
      .eq('resource_id', resourceId)
      .eq('user_id', userId)
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to remove upvote.'))
    }
    return false
  }

  const { error } = await client.from('resource_upvotes').insert({
    resource_id: resourceId,
    user_id: userId,
  })
  if (error && error.code !== '23505') {
    throw new Error(formatSupabaseError(error, 'Failed to record upvote.'))
  }
  return true
}

export async function toggleCommunityMembership(
  communityId: string,
  userId: string,
  currentlyMember: boolean,
): Promise<boolean> {
  const client = getSupabaseClient()

  if (currentlyMember) {
    const { error } = await client
      .from('community_members')
      .delete()
      .eq('community_id', communityId)
      .eq('user_id', userId)
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to leave community.'))
    }
    return false
  }

  const { error } = await client.from('community_members').insert({
    community_id: communityId,
    user_id: userId,
  })
  if (error && error.code !== '23505') {
    throw new Error(formatSupabaseError(error, 'Failed to join community.'))
  }
  return true
}

const REQUEST_SELECT = `
  id,
  subject_id,
  curriculum_subject_id,
  unit_id,
  community_id,
  category_id,
  requester_id,
  title,
  details,
  status,
  fulfilled_resource_id,
  created_at,
  category:resource_categories!material_requests_category_id_fkey ( id, slug, name ),
  subject:subjects!material_requests_subject_id_fkey ( id, code, name ),
  curriculum_subject:curriculum_subjects!material_requests_curriculum_subject_id_fkey (
    id,
    subject:subjects!curriculum_subjects_subject_id_fkey ( id, code, name )
  ),
  unit:units!material_requests_unit_id_fkey ( id, unit_number, title ),
  community:communities!material_requests_community_id_fkey ( id, name ),
  requester:profiles!material_requests_requester_id_fkey ( id, full_name ),
  responses:request_responses!request_responses_request_id_fkey (
    id,
    request_id,
    responder_id,
    resource_id,
    message,
    status,
    created_at,
    responder:profiles!request_responses_responder_id_fkey ( id, full_name ),
    resource:resources!request_responses_resource_id_fkey ( id, title )
  )
`

interface RequestResponseQueryRow {
  id: string
  request_id: string
  responder_id: string
  resource_id: string | null
  message: string | null
  status: string
  created_at: string
  responder: { id: string; full_name: string } | null
  resource: { id: string; title: string } | null
}

interface MaterialRequestQueryRow {
  id: string
  subject_id: string | null
  curriculum_subject_id: string | null
  unit_id: string | null
  community_id: string | null
  category_id: string
  requester_id: string
  title: string
  details: string | null
  status: RequestStatusDb
  fulfilled_resource_id: string | null
  created_at: string
  category: { id: string; slug: string; name: string } | null
  subject: { id: string; code: string; name: string } | null
  curriculum_subject: {
    id: string
    subject: { id: string; code: string; name: string } | null
  } | null
  unit: { id: string; unit_number: number; title: string } | null
  community: { id: string; name: string } | null
  requester: { id: string; full_name: string } | null
  responses: RequestResponseQueryRow[] | null
}

function normalizeResponseStatus(
  value: string,
): RequestResponseItem['status'] {
  if (value === 'accepted' || value === 'declined') return value
  return 'submitted'
}

function mapRequestRow(row: MaterialRequestQueryRow): MaterialRequestItem {
  const effectiveSubject = row.curriculum_subject?.subject ?? row.subject ?? null

  return {
    id: row.id,
    subjectId: row.subject_id ?? effectiveSubject?.id ?? null,
    curriculumSubjectId: row.curriculum_subject_id,
    subjectCode: effectiveSubject?.code ?? 'SUB',
    subjectName: effectiveSubject?.name ?? 'Subject',
    unitId: row.unit_id,
    unitNumber: row.unit?.unit_number ?? null,
    unitTitle: row.unit?.title ?? null,
    communityId: row.community_id,
    communityName: row.community?.name ?? null,
    requesterId: row.requester_id,
    requesterName: row.requester?.full_name ?? 'Student',
    title: row.title,
    details: row.details,
    categoryId: row.category_id,
    categorySlug: row.category?.slug ?? 'other',
    categoryLabel: row.category?.name ?? 'Other',
    status: row.status,
    fulfilledResourceId: row.fulfilled_resource_id,
    createdAt: row.created_at,
    postedDateLabel: formatShortDate(row.created_at),
    responses: (row.responses ?? []).map((resp) => ({
      id: resp.id,
      requestId: resp.request_id,
      responderId: resp.responder_id,
      responderName: resp.responder?.full_name ?? 'Student Contributor',
      resourceId: resp.resource_id,
      resourceTitle: resp.resource?.title ?? null,
      message: resp.message,
      status: normalizeResponseStatus(resp.status),
      createdAt: resp.created_at,
      postedDateLabel: formatShortDate(resp.created_at),
    })),
  }
}

export async function fetchMaterialRequests(): Promise<MaterialRequestItem[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('material_requests')
    .select(REQUEST_SELECT)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load material requests.'))
  }

  return ((data ?? []) as unknown as MaterialRequestQueryRow[]).map(mapRequestRow)
}

export interface CreateMaterialRequestInput {
  requesterId: string
  subjectId?: string | null
  curriculumSubjectId?: string | null
  unitId?: string | null
  communityId?: string | null
  categoryId: string
  title: string
  details?: string
}

export async function createMaterialRequest(
  input: CreateMaterialRequestInput,
): Promise<MaterialRequestItem> {
  const client = getSupabaseClient()
  const cleanedTitle = input.title.trim()
  if (cleanedTitle.length < 3 || cleanedTitle.length > 200) {
    throw new Error('Request title must be between 3 and 200 characters.')
  }
  const cleanedDetails = input.details?.trim() || null
  if (cleanedDetails && cleanedDetails.length > 2000) {
    throw new Error('Request details must not exceed 2000 characters.')
  }

  const { data, error } = await client
    .from('material_requests')
    .insert({
      requester_id: input.requesterId,
      subject_id: input.subjectId || null,
      curriculum_subject_id: input.curriculumSubjectId || null,
      unit_id: input.unitId || null,
      community_id: input.communityId || null,
      category_id: input.categoryId,
      title: cleanedTitle,
      details: cleanedDetails,
    })
    .select(REQUEST_SELECT)
    .single()

  if (error || !data) {
    throw new Error(formatSupabaseError(error, 'Failed to post material request.'))
  }

  return mapRequestRow(data as unknown as MaterialRequestQueryRow)
}

export async function deleteMaterialRequest(requestId: string): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client
    .from('material_requests')
    .delete()
    .eq('id', requestId)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to delete material request.'))
  }
}

export async function createRequestResponse(input: {
  requestId: string
  responderId: string
  resourceId?: string | null
  message?: string
}): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client.from('request_responses').insert({
    request_id: input.requestId,
    responder_id: input.responderId,
    resource_id: input.resourceId || null,
    message: input.message?.trim() || null,
  })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to submit response.'))
  }
}

export async function acceptRequestResponse(responseId: string): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client.rpc('accept_request_response', {
    target_response_id: responseId,
  })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to accept request response.'))
  }
}

export async function fetchNotifications(userId: string): Promise<NotificationItem[]> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load notifications.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    actorId: row.actor_id,
    type: row.type,
    title: row.title,
    body: row.body,
    linkPath: row.link_path,
    isRead: row.is_read,
    createdAt: row.created_at,
    dateLabel: formatShortDate(row.created_at),
  }))
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update notification.'))
  }
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to mark notifications read.'))
  }
}

export async function reportStudyMaterial(input: {
  resourceId: string
  reporterId: string
  reason: string
  details?: string
}): Promise<void> {
  const client = getSupabaseClient()
  const cleanedReason = input.reason.trim()
  if (cleanedReason.length < 4 || cleanedReason.length > 300) {
    throw new Error('Report reason must be between 4 and 300 characters.')
  }
  const cleanedDetails = input.details?.trim() || null
  if (cleanedDetails && cleanedDetails.length > 2000) {
    throw new Error('Report details must not exceed 2000 characters.')
  }

  const { error } = await client.from('reports').insert({
    resource_id: input.resourceId,
    reporter_id: input.reporterId,
    reason: cleanedReason,
    details: cleanedDetails,
  })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to submit report.'))
  }
}
