import { env } from '@/config/env'
import { formatSupabaseError, getSupabaseClient } from '@/lib/supabase'
import type { MaterialCategoryDb, RequestStatusDb } from '@/types/database'

export type MaterialCategoryLabel =
  | 'Notes'
  | 'Previous Year Papers'
  | 'Assignments'
  | 'Practicals'
  | 'Reference'

export type MaterialFileExtensionLabel = 'PDF' | 'DOCX' | 'PPTX' | 'PNG' | 'JPG' | 'FILE'

export const MATERIAL_CATEGORY_OPTIONS: ReadonlyArray<{
  value: MaterialCategoryDb
  label: MaterialCategoryLabel
}> = [
  { value: 'notes', label: 'Notes' },
  { value: 'pyq', label: 'Previous Year Papers' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'lab_manual', label: 'Practicals' },
  { value: 'reference', label: 'Reference' },
]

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

export function getCategoryLabel(category: MaterialCategoryDb): MaterialCategoryLabel {
  switch (category) {
    case 'notes':
      return 'Notes'
    case 'pyq':
      return 'Previous Year Papers'
    case 'assignment':
      return 'Assignments'
    case 'lab_manual':
      return 'Practicals'
    case 'reference':
      return 'Reference'
  }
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

export interface StudyMaterialItem {
  id: string
  unitId: string
  uploaderId: string
  uploaderName: string
  title: string
  description: string | null
  category: MaterialCategoryDb
  categoryLabel: MaterialCategoryLabel
  filePath: string
  fileName: string
  fileSizeBytes: number
  fileSizeLabel: string
  mimeType: string
  fileExtensionLabel: MaterialFileExtensionLabel
  academicYear: string | null
  downloadCount: number
  upvoteCount: number
  createdAt: string
  uploadDateLabel: string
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
  degreeCourseId: string | null
  degreeCourseShortCode: string | null
  collegeId: string | null
  collegeName: string | null
  collegeShortCode: string | null
}

export interface MaterialRequestItem {
  id: string
  subjectId: string
  subjectCode: string
  subjectName: string
  unitId: string | null
  unitNumber: number | null
  unitTitle: string | null
  requesterId: string
  requesterName: string
  title: string
  details: string | null
  category: MaterialCategoryDb
  categoryLabel: MaterialCategoryLabel
  status: RequestStatusDb
  fulfilledMaterialId: string | null
  createdAt: string
  postedDateLabel: string
}

const MATERIAL_SELECT = `
  id,
  unit_id,
  uploader_id,
  title,
  description,
  category,
  file_path,
  file_name,
  file_size_bytes,
  mime_type,
  academic_year,
  download_count,
  upvote_count,
  created_at,
  uploader:profiles!study_materials_uploader_id_fkey ( id, full_name ),
  unit:units!study_materials_unit_id_fkey (
    id,
    unit_number,
    title,
    subject:subjects!units_subject_id_fkey (
      id,
      code,
      name,
      semester:semesters!subjects_semester_id_fkey (
        id,
        semester_number,
        label,
        branch:branches!semesters_branch_id_fkey (
          id,
          name,
          short_code,
          degree_course:degree_courses!branches_degree_course_id_fkey (
            id,
            short_code,
            college:colleges!degree_courses_college_id_fkey (
              id,
              name,
              short_code
            )
          )
        )
      )
    )
  )
`

interface MaterialQueryRow {
  id: string
  unit_id: string
  uploader_id: string
  title: string
  description: string | null
  category: MaterialCategoryDb
  file_path: string
  file_name: string
  file_size_bytes: number
  mime_type: string
  academic_year: string | null
  download_count: number
  upvote_count: number
  created_at: string
  uploader: { id: string; full_name: string } | null
  unit: {
    id: string
    unit_number: number
    title: string
    subject: {
      id: string
      code: string
      name: string
      semester: {
        id: string
        semester_number: number
        label: string
        branch: {
          id: string
          name: string
          short_code: string
          degree_course: {
            id: string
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
  } | null
}

export function getMaterialPublicUrl(filePath: string): string {
  const client = getSupabaseClient()
  const { data } = client.storage.from(env.storageBucket).getPublicUrl(filePath)
  return data.publicUrl
}

function mapMaterialRow(row: MaterialQueryRow): StudyMaterialItem {
  const subject = row.unit?.subject ?? null
  const semester = subject?.semester ?? null
  const branch = semester?.branch ?? null
  const degreeCourse = branch?.degree_course ?? null
  const college = degreeCourse?.college ?? null

  return {
    id: row.id,
    unitId: row.unit_id,
    uploaderId: row.uploader_id,
    uploaderName: row.uploader?.full_name ?? 'Student Contributor',
    title: row.title,
    description: row.description,
    category: row.category,
    categoryLabel: getCategoryLabel(row.category),
    filePath: row.file_path,
    fileName: row.file_name,
    fileSizeBytes: row.file_size_bytes,
    fileSizeLabel: formatFileSize(row.file_size_bytes),
    mimeType: row.mime_type,
    fileExtensionLabel: getFileExtensionLabel(row.mime_type, row.file_name),
    academicYear: row.academic_year,
    downloadCount: row.download_count,
    upvoteCount: row.upvote_count,
    createdAt: row.created_at,
    uploadDateLabel: formatShortDate(row.created_at),
    publicUrl: getMaterialPublicUrl(row.file_path),
    unitNumber: row.unit?.unit_number ?? null,
    unitTitle: row.unit?.title ?? null,
    subjectId: subject?.id ?? null,
    subjectCode: subject?.code ?? 'SUB',
    subjectName: subject?.name ?? 'Subject',
    semesterId: semester?.id ?? null,
    semesterNumber: semester?.semester_number ?? null,
    semesterLabel: semester?.label ?? null,
    branchId: branch?.id ?? null,
    branchName: branch?.name ?? null,
    branchShortCode: branch?.short_code ?? null,
    degreeCourseId: degreeCourse?.id ?? null,
    degreeCourseShortCode: degreeCourse?.short_code ?? null,
    collegeId: college?.id ?? null,
    collegeName: college?.name ?? null,
    collegeShortCode: college?.short_code ?? null,
  }
}

export async function fetchStudyMaterials(filters?: {
  unitId?: string
  category?: MaterialCategoryDb
  uploaderId?: string
  limit?: number
}): Promise<StudyMaterialItem[]> {
  const client = getSupabaseClient()
  let query = client
    .from('study_materials')
    .select(MATERIAL_SELECT)
    .order('created_at', { ascending: false })

  if (filters?.unitId) {
    query = query.eq('unit_id', filters.unitId)
  }
  if (filters?.category) {
    query = query.eq('category', filters.category)
  }
  if (filters?.uploaderId) {
    query = query.eq('uploader_id', filters.uploaderId)
  }
  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load study materials.'))
  }

  return ((data ?? []) as unknown as MaterialQueryRow[]).map(mapMaterialRow)
}

function sanitizeStorageFileName(fileName: string): string {
  const normalized = fileName.trim().replace(/\s+/g, '_')
  const cleaned = normalized.replace(/[^a-zA-Z0-9._-]/g, '')
  return cleaned || 'material.pdf'
}

export function resolveAllowedMimeType(file: File): string {
  if (ALLOWED_MATERIAL_MIME_TYPES.has(file.type)) {
    return file.type
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXTENSION_TO_MIME[ext] ?? ''
}

export function validateUploadFile(file: File): { valid: true; mimeType: string } | { valid: false; error: string } {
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
      error: 'Unsupported file type. Allowed formats: PDF, DOCX, PPTX, PNG, JPG.',
    }
  }

  return { valid: true, mimeType }
}

export interface UploadStudyMaterialInput {
  uploaderId: string
  unitId: string
  title: string
  description?: string
  category: MaterialCategoryDb
  academicYear?: string
  file: File
  fulfillRequestId?: string
}

export async function uploadStudyMaterial(
  input: UploadStudyMaterialInput,
): Promise<StudyMaterialItem> {
  const client = getSupabaseClient()
  const validation = validateUploadFile(input.file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const cleanedTitle = input.title.trim()
  if (cleanedTitle.length < 3) {
    throw new Error('Title must be at least 3 characters.')
  }

  const safeName = sanitizeStorageFileName(input.file.name)
  const objectId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

  // First path segment must match auth.uid() to satisfy storage.objects RLS policy
  const filePath = `${input.uploaderId}/${input.unitId}/${objectId}_${safeName}`

  const { error: uploadError } = await client.storage
    .from(env.storageBucket)
    .upload(filePath, input.file, {
      contentType: validation.mimeType,
      upsert: false,
    })

  if (uploadError) {
    throw new Error(formatSupabaseError(uploadError, 'Failed to upload file to Supabase Storage.'))
  }

  const { data: insertedRow, error: insertError } = await client
    .from('study_materials')
    .insert({
      unit_id: input.unitId,
      uploader_id: input.uploaderId,
      title: cleanedTitle,
      description: input.description?.trim() || null,
      category: input.category,
      file_path: filePath,
      file_name: input.file.name,
      file_size_bytes: input.file.size,
      mime_type: validation.mimeType,
      academic_year: input.academicYear?.trim() || null,
    })
    .select(MATERIAL_SELECT)
    .single()

  if (insertError || !insertedRow) {
    // Roll back Storage upload so no orphaned file remains on Free Tier quota
    await client.storage.from(env.storageBucket).remove([filePath])
    throw new Error(
      formatSupabaseError(insertError, 'Failed to save study material metadata.'),
    )
  }

  if (input.fulfillRequestId) {
    await client.rpc('fulfill_material_request', {
      target_request_id: input.fulfillRequestId,
      target_material_id: (insertedRow as unknown as MaterialQueryRow).id,
    })
  }

  return mapMaterialRow(insertedRow as unknown as MaterialQueryRow)
}

export async function deleteStudyMaterial(
  materialId: string,
  filePath: string,
): Promise<void> {
  const client = getSupabaseClient()

  const { error: deleteError } = await client
    .from('study_materials')
    .delete()
    .eq('id', materialId)

  if (deleteError) {
    throw new Error(formatSupabaseError(deleteError, 'Failed to delete study material.'))
  }

  await client.storage.from(env.storageBucket).remove([filePath])
}

export async function incrementMaterialDownload(materialId: string): Promise<void> {
  const client = getSupabaseClient()
  const { error } = await client.rpc('increment_material_download', {
    target_material_id: materialId,
  })
  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to record download count.'))
  }
}

export async function fetchUserMaterialInteractions(userId: string): Promise<{
  bookmarkedIds: string[]
  votedIds: string[]
}> {
  const client = getSupabaseClient()

  const [bookmarksRes, votesRes] = await Promise.all([
    client.from('material_bookmarks').select('material_id').eq('user_id', userId),
    client.from('material_votes').select('material_id').eq('user_id', userId),
  ])

  if (bookmarksRes.error) {
    throw new Error(formatSupabaseError(bookmarksRes.error, 'Failed to load bookmarks.'))
  }
  if (votesRes.error) {
    throw new Error(formatSupabaseError(votesRes.error, 'Failed to load upvotes.'))
  }

  return {
    bookmarkedIds: (bookmarksRes.data ?? []).map((row) => row.material_id),
    votedIds: (votesRes.data ?? []).map((row) => row.material_id),
  }
}

export async function toggleMaterialBookmark(
  materialId: string,
  userId: string,
  currentlyBookmarked: boolean,
): Promise<boolean> {
  const client = getSupabaseClient()

  if (currentlyBookmarked) {
    const { error } = await client
      .from('material_bookmarks')
      .delete()
      .eq('material_id', materialId)
      .eq('user_id', userId)
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to remove bookmark.'))
    }
    return false
  }

  const { error } = await client.from('material_bookmarks').insert({
    material_id: materialId,
    user_id: userId,
  })
  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to save bookmark.'))
  }
  return true
}

export async function toggleMaterialVote(
  materialId: string,
  userId: string,
  currentlyVoted: boolean,
): Promise<boolean> {
  const client = getSupabaseClient()

  if (currentlyVoted) {
    const { error } = await client
      .from('material_votes')
      .delete()
      .eq('material_id', materialId)
      .eq('user_id', userId)
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to remove upvote.'))
    }
    return false
  }

  const { error } = await client.from('material_votes').insert({
    material_id: materialId,
    user_id: userId,
  })
  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to record upvote.'))
  }
  return true
}

const REQUEST_SELECT = `
  id,
  subject_id,
  unit_id,
  requester_id,
  title,
  details,
  category,
  status,
  fulfilled_material_id,
  created_at,
  subject:subjects!material_requests_subject_id_fkey ( id, code, name ),
  unit:units!material_requests_unit_id_fkey ( id, unit_number, title ),
  requester:profiles!material_requests_requester_id_fkey ( id, full_name )
`

interface MaterialRequestQueryRow {
  id: string
  subject_id: string
  unit_id: string | null
  requester_id: string
  title: string
  details: string | null
  category: MaterialCategoryDb
  status: RequestStatusDb
  fulfilled_material_id: string | null
  created_at: string
  subject: { id: string; code: string; name: string } | null
  unit: { id: string; unit_number: number; title: string } | null
  requester: { id: string; full_name: string } | null
}

function mapRequestRow(row: MaterialRequestQueryRow): MaterialRequestItem {
  return {
    id: row.id,
    subjectId: row.subject_id,
    subjectCode: row.subject?.code ?? 'SUB',
    subjectName: row.subject?.name ?? 'Subject',
    unitId: row.unit_id,
    unitNumber: row.unit?.unit_number ?? null,
    unitTitle: row.unit?.title ?? null,
    requesterId: row.requester_id,
    requesterName: row.requester?.full_name ?? 'Student',
    title: row.title,
    details: row.details,
    category: row.category,
    categoryLabel: getCategoryLabel(row.category),
    status: row.status,
    fulfilledMaterialId: row.fulfilled_material_id,
    createdAt: row.created_at,
    postedDateLabel: formatShortDate(row.created_at),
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
  subjectId: string
  unitId?: string | null
  title: string
  details?: string
  category: MaterialCategoryDb
}

export async function createMaterialRequest(
  input: CreateMaterialRequestInput,
): Promise<MaterialRequestItem> {
  const client = getSupabaseClient()
  const cleanedTitle = input.title.trim()
  if (cleanedTitle.length < 3) {
    throw new Error('Request title must be at least 3 characters.')
  }

  const { data, error } = await client
    .from('material_requests')
    .insert({
      requester_id: input.requesterId,
      subject_id: input.subjectId,
      unit_id: input.unitId || null,
      title: cleanedTitle,
      details: input.details?.trim() || null,
      category: input.category,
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

export async function reportStudyMaterial(input: {
  materialId: string
  reporterId: string
  reason: string
}): Promise<void> {
  const client = getSupabaseClient()
  const cleanedReason = input.reason.trim()
  if (cleanedReason.length < 4) {
    throw new Error('Please provide a brief reason (at least 4 characters).')
  }

  const { error } = await client.from('material_reports').insert({
    material_id: input.materialId,
    reporter_id: input.reporterId,
    reason: cleanedReason,
  })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to submit report.'))
  }
}
