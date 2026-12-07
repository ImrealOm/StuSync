import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  UploadCloud,
  X,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
  Select,
  Textarea,
} from '@/components/ui'
import { env } from '@/config/env'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import {
  formatFileSize,
  getFileExtensionLabel,
  validateUploadFileSignature,
  type UploadProgressInfo,
} from '@/features/materials'
import { formatSupabaseError } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import type { ResourceVisibilityDb } from '@/types/database'

const MOBILE_FRIENDLY_ACCEPT = [
  '.pdf',
  '.docx',
  '.pptx',
  '.png',
  '.jpg',
  '.jpeg',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
].join(',')

export function DashboardUploadPage() {
  const {
    profile,
    catalog,
    requests,
    uploadMaterial,
    proposeAcademicEntity,
  } = useDashboard()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const requestId = searchParams.get('requestId') ?? ''
  const initialCategorySlug = searchParams.get('category') ?? ''
  const initialCommunityId = searchParams.get('communityId') ?? ''

  const targetRequest = useMemo(
    () =>
      requests.find((r) => r.id === requestId && r.status === 'open') ?? null,
    [requestId, requests],
  )

  const [collegeId, setCollegeId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [branchId, setBranchId] = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [curriculumSubjectId, setCurriculumSubjectId] = useState('')
  const [unitId, setUnitId] = useState<string>('UNSET')

  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [visibility, setVisibility] = useState<ResourceVisibilityDb>('public')
  const [selectedCommunityIds, setSelectedCommunityIds] = useState<string[]>(() =>
    initialCommunityId ? [initialCommunityId] : [],
  )
  const [academicYear, setAcademicYear] = useState('2026-27')
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [verifiedMimeType, setVerifiedMimeType] = useState<string>('')
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null)
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [proposalSuccess, setProposalSuccess] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<UploadProgressInfo>({
    percent: 0,
    label: '',
  })
  const previewUrlRef = useRef<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Propose missing unit via moderated academic_entity_requests queue
  const [showProposalForm, setShowProposalForm] = useState(false)
  const [newUnitNumber, setNewUnitNumber] = useState('1')
  const [newUnitTitle, setNewUnitTitle] = useState('')
  const [submittingProposal, setSubmittingProposal] = useState(false)

  // Cascading hierarchy resolution without synchronous setState in effects
  const activeCollegeId = useMemo(() => {
    if (collegeId && catalog.colleges.some((c) => c.id === collegeId)) {
      return collegeId
    }
    if (
      profile?.collegeId &&
      catalog.colleges.some((c) => c.id === profile.collegeId)
    ) {
      return profile.collegeId
    }
    return catalog.colleges[0]?.id ?? ''
  }, [catalog.colleges, collegeId, profile])

  const availableCourses = useMemo(
    () => catalog.courses.filter((c) => c.collegeId === activeCollegeId),
    [activeCollegeId, catalog.courses],
  )

  const activeCourseId = useMemo(() => {
    if (courseId && availableCourses.some((c) => c.id === courseId)) {
      return courseId
    }
    if (
      profile?.courseId &&
      availableCourses.some((c) => c.id === profile.courseId)
    ) {
      return profile.courseId
    }
    return availableCourses[0]?.id ?? ''
  }, [availableCourses, courseId, profile])

  const availableBranches = useMemo(
    () => catalog.branches.filter((b) => b.courseId === activeCourseId),
    [activeCourseId, catalog.branches],
  )

  const activeBranchId = useMemo(() => {
    if (branchId && availableBranches.some((b) => b.id === branchId)) {
      return branchId
    }
    if (
      profile?.branchId &&
      availableBranches.some((b) => b.id === profile.branchId)
    ) {
      return profile.branchId
    }
    return availableBranches[0]?.id ?? ''
  }, [availableBranches, branchId, profile])

  const availableSemesters = useMemo(
    () => catalog.semesters.filter((s) => s.branchId === activeBranchId),
    [activeBranchId, catalog.semesters],
  )

  const activeSemesterId = useMemo(() => {
    if (semesterId && availableSemesters.some((s) => s.id === semesterId)) {
      return semesterId
    }
    if (
      profile?.semesterId &&
      availableSemesters.some((s) => s.id === profile.semesterId)
    ) {
      return profile.semesterId
    }
    return availableSemesters[0]?.id ?? ''
  }, [availableSemesters, profile, semesterId])

  const availableCurriculumSubjects = useMemo(
    () =>
      catalog.curriculumSubjects.filter(
        (cs) => cs.semesterId === activeSemesterId,
      ),
    [activeSemesterId, catalog.curriculumSubjects],
  )

  const activeCurriculumSubject = useMemo(() => {
    if (
      curriculumSubjectId &&
      availableCurriculumSubjects.some((cs) => cs.id === curriculumSubjectId)
    ) {
      return (
        availableCurriculumSubjects.find(
          (cs) => cs.id === curriculumSubjectId,
        ) ?? null
      )
    }
    if (targetRequest?.curriculumSubjectId) {
      const matched = availableCurriculumSubjects.find(
        (cs) => cs.id === targetRequest.curriculumSubjectId,
      )
      if (matched) return matched
    }
    if (targetRequest?.subjectId) {
      const matched = availableCurriculumSubjects.find(
        (cs) => cs.subjectId === targetRequest.subjectId,
      )
      if (matched) return matched
    }
    return availableCurriculumSubjects[0] ?? null
  }, [availableCurriculumSubjects, curriculumSubjectId, targetRequest])

  const activeCurriculumSubjectId = activeCurriculumSubject?.id ?? ''
  const activeSubjectId = activeCurriculumSubject?.subjectId ?? ''

  const availableUnits = useMemo(
    () => catalog.units.filter((u) => u.subjectId === activeSubjectId),
    [activeSubjectId, catalog.units],
  )

  const activeUnitId = useMemo(() => {
    if (unitId === '') return ''
    if (unitId !== 'UNSET' && availableUnits.some((u) => u.id === unitId)) {
      return unitId
    }
    if (
      targetRequest?.unitId &&
      availableUnits.some((u) => u.id === targetRequest.unitId)
    ) {
      return targetRequest.unitId
    }
    return ''
  }, [availableUnits, targetRequest, unitId])

  const activeCategoryId = useMemo(() => {
    if (
      categoryId &&
      catalog.resourceCategories.some((c) => c.id === categoryId)
    ) {
      return categoryId
    }
    if (
      targetRequest &&
      catalog.resourceCategories.some((c) => c.id === targetRequest.categoryId)
    ) {
      return targetRequest.categoryId
    }
    if (initialCategorySlug) {
      const matched = catalog.resourceCategories.find(
        (c) => c.slug === initialCategorySlug,
      )
      if (matched) return matched.id
    }
    return catalog.resourceCategories[0]?.id ?? ''
  }, [
    catalog.resourceCategories,
    categoryId,
    initialCategorySlug,
    targetRequest,
  ])

  const toggleCommunitySelection = (id: string) => {
    setSelectedCommunityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = null
      }
    }
  }, [])

  const replaceLocalPreviewUrl = (nextUrl: string | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
    }
    previewUrlRef.current = nextUrl
    setLocalPreviewUrl(nextUrl)
  }

  const processSelectedFile = async (file: File | null) => {
    setFileError(null)
    if (!file) {
      setSelectedFile(null)
      setVerifiedMimeType('')
      replaceLocalPreviewUrl(null)
      return
    }
    const validation = await validateUploadFileSignature(file)
    if (!validation.valid) {
      setFileError(validation.error)
      setSelectedFile(null)
      setVerifiedMimeType('')
      replaceLocalPreviewUrl(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      return
    }
    const supportsLocalPreview =
      validation.mimeType.startsWith('image/') ||
      validation.mimeType === 'application/pdf'
    replaceLocalPreviewUrl(
      supportsLocalPreview ? URL.createObjectURL(file) : null,
    )
    setVerifiedMimeType(validation.mimeType)
    setSelectedFile(file)
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    await processSelectedFile(file)
  }

  const handleFileDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDraggingFile(false)
    const file = event.dataTransfer.files?.[0] ?? null
    await processSelectedFile(file)
  }

  const clearSelectedFile = () => {
    setSelectedFile(null)
    setVerifiedMimeType('')
    setFileError(null)
    replaceLocalPreviewUrl(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmitUnitProposal = async () => {
    if (!activeSubjectId || submittingProposal) return
    setSubmitError(null)
    setProposalSuccess(null)
    const parsedNum = Number(newUnitNumber)
    if (!Number.isInteger(parsedNum) || parsedNum < 0) {
      setSubmitError('Unit number must be a whole number (0 or higher).')
      return
    }
    if (newUnitTitle.trim().length < 2) {
      setSubmitError('Please enter a unit title (at least 2 characters).')
      return
    }

    setSubmittingProposal(true)
    try {
      await proposeAcademicEntity({
        entityType: 'unit',
        parentId: activeSubjectId,
        proposedData: {
          unit_number: parsedNum,
          title: newUnitTitle.trim(),
        },
        reason: `Requested during upload for ${activeCurriculumSubject?.subjectCode ?? 'subject'}`,
      })
      setNewUnitTitle('')
      setShowProposalForm(false)
      setProposalSuccess(
        'Unit request submitted for moderator approval. You can still upload now at the subject level.',
      )
    } catch (err) {
      setSubmitError(
        formatSupabaseError(err, 'Could not submit unit proposal.'),
      )
    } finally {
      setSubmittingProposal(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)

    if (!activeCurriculumSubjectId) {
      setSubmitError(
        'Please choose a semester that has a curriculum subject before uploading.',
      )
      return
    }
    if (!activeCategoryId) {
      setSubmitError('Please select a resource category.')
      return
    }
    if (visibility === 'community' && selectedCommunityIds.length === 0) {
      setSubmitError(
        'Select at least one community when visibility is set to Community Only.',
      )
      return
    }
    if (!selectedFile) {
      setFileError(
        'Please choose a PDF, DOCX, PPTX, PNG, or JPG file to upload.',
      )
      return
    }

    setUploading(true)
    setUploadProgress({ percent: 8, label: 'Preparing upload...' })
    try {
      await uploadMaterial({
        curriculumSubjectId: activeCurriculumSubjectId,
        unitId: activeUnitId || null,
        categoryId: activeCategoryId,
        title,
        description,
        academicYear,
        visibility,
        communityIds: selectedCommunityIds,
        file: selectedFile,
        fulfillRequestId: targetRequest?.id,
        onProgress: setUploadProgress,
      })
      navigate('/dashboard/uploads')
    } catch (err) {
      setSubmitError(formatSupabaseError(err, 'Upload failed.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Contribute Material"
        title="Upload Study Material"
        description={`Upload notes, PYQs, question banks, or practicals directly to Supabase Storage (${env.storageBucket}) and share across any semester community.`}
        actions={
          <Button asChild variant="outline">
            <Link to="/dashboard/uploads">View My Uploads</Link>
          </Button>
        }
      />

      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <UploadCloud
                className="size-4 text-brand-accent-text"
                aria-hidden="true"
              />
              <CardTitle as="h2">Study Material Details</CardTitle>
            </span>
            <Badge variant="accent">Max {env.maxUploadSizeMb} MB</Badge>
          </div>
          <CardDescription>
            Files are stored in Supabase Storage bucket{' '}
            <code>{env.storageBucket}</code> and linked via{' '}
            <code>curriculum_subjects</code>, optional <code>units</code>, and{' '}
            <code>community_resources</code>.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {targetRequest ? (
              <div className="rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-3.5 text-xs text-brand-accent-text">
                Responding to peer request:{' '}
                <strong>{targetRequest.title}</strong> ({targetRequest.subjectCode}
                )
              </div>
            ) : null}

            {proposalSuccess ? (
              <div
                role="status"
                className="rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-3.5 text-xs text-brand-accent-text"
              >
                {proposalSuccess}
              </div>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-foreground"
              >
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            ) : null}

            <InputField
              label="Resource title"
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g., Engineering Mathematics Unit 1 Matrix Notes"
              minLength={3}
              required
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="upload-college"
                  className="text-sm font-medium text-foreground"
                >
                  College
                </label>
                <Select
                  id="upload-college"
                  value={activeCollegeId}
                  onChange={(e) => {
                    setCollegeId(e.target.value)
                    setCourseId('')
                    setBranchId('')
                    setSemesterId('')
                    setCurriculumSubjectId('')
                    setUnitId('UNSET')
                  }}
                >
                  {catalog.colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortCode})
                      {c.isDemo ? ' [Demo]' : ''}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="upload-course"
                  className="text-sm font-medium text-foreground"
                >
                  Course
                </label>
                <Select
                  id="upload-course"
                  value={activeCourseId}
                  onChange={(e) => {
                    setCourseId(e.target.value)
                    setBranchId('')
                    setSemesterId('')
                    setCurriculumSubjectId('')
                    setUnitId('UNSET')
                  }}
                >
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortCode} · {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="upload-branch"
                  className="text-sm font-medium text-foreground"
                >
                  Branch
                </label>
                <Select
                  id="upload-branch"
                  value={activeBranchId}
                  onChange={(e) => {
                    setBranchId(e.target.value)
                    setSemesterId('')
                    setCurriculumSubjectId('')
                    setUnitId('UNSET')
                  }}
                >
                  {availableBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortCode} · {b.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="upload-semester"
                  className="text-sm font-medium text-foreground"
                >
                  Semester
                </label>
                <Select
                  id="upload-semester"
                  value={activeSemesterId}
                  onChange={(e) => {
                    setSemesterId(e.target.value)
                    setCurriculumSubjectId('')
                    setUnitId('UNSET')
                  }}
                >
                  {availableSemesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="upload-subject"
                  className="text-sm font-medium text-foreground"
                >
                  Curriculum Subject
                </label>
                <Select
                  id="upload-subject"
                  value={activeCurriculumSubjectId}
                  onChange={(e) => {
                    setCurriculumSubjectId(e.target.value)
                    setUnitId('UNSET')
                  }}
                >
                  {availableCurriculumSubjects.length === 0 ? (
                    <option value="">No curriculum subjects in this semester yet</option>
                  ) : (
                    availableCurriculumSubjects.map((cs) => (
                      <option key={cs.id} value={cs.id}>
                        {cs.subjectCode} · {cs.subjectName}
                      </option>
                    ))
                  )}
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="upload-unit"
                    className="text-sm font-medium text-foreground"
                  >
                    Unit (optional)
                  </label>
                  {activeSubjectId ? (
                    <button
                      type="button"
                      onClick={() => setShowProposalForm((v) => !v)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-medium text-brand-accent-text [@media(hover:hover)]:hover:underline cursor-pointer sm:min-h-7 sm:px-1"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>
                        {showProposalForm ? 'Cancel' : 'Propose missing unit'}
                      </span>
                    </button>
                  ) : null}
                </div>
                <Select
                  id="upload-unit"
                  value={activeUnitId}
                  onChange={(e) => setUnitId(e.target.value)}
                >
                  <option value="">Whole subject / No specific unit</option>
                  {availableUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {u.unitNumber} · {u.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {showProposalForm ? (
              <div className="space-y-3 rounded-xl border border-border bg-background p-4">
                <p className="text-xs font-semibold text-foreground">
                  Propose a new unit for moderator approval
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <InputField
                    label="Unit #"
                    name="new_unit_number"
                    type="number"
                    min={0}
                    max={100}
                    value={newUnitNumber}
                    onChange={(e) => setNewUnitNumber(e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <InputField
                      label="Unit title"
                      name="new_unit_title"
                      value={newUnitTitle}
                      onChange={(e) => setNewUnitTitle(e.target.value)}
                      placeholder="e.g., Vector Spaces & Linear Transformations"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={submittingProposal}
                  onClick={() => void handleSubmitUnitProposal()}
                >
                  {submittingProposal
                    ? 'Submitting Proposal...'
                    : 'Submit Unit Request'}
                </Button>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="upload-category"
                  className="text-sm font-medium text-foreground"
                >
                  Category
                </label>
                <Select
                  id="upload-category"
                  value={activeCategoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  {catalog.resourceCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="upload-visibility"
                  className="text-sm font-medium text-foreground"
                >
                  Visibility
                </label>
                <Select
                  id="upload-visibility"
                  value={visibility}
                  onChange={(event) =>
                    setVisibility(event.target.value as ResourceVisibilityDb)
                  }
                >
                  <option value="public">Public (All students)</option>
                  <option value="community">Community members only</option>
                  <option value="private">Private (Only me)</option>
                </Select>
              </div>

              <InputField
                label="Academic year (optional)"
                name="academic_year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="e.g., 2026-27"
              />
            </div>

            {catalog.communities.length > 0 ? (
              <div className="space-y-2 rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs font-semibold text-foreground">
                  Share in Communities (optional — contribute across any semester)
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {catalog.communities.map((com) => {
                    const checked = selectedCommunityIds.includes(com.id)
                    return (
                      <label
                        key={com.id}
                        className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-xs [@media(hover:hover)]:hover:bg-accent/50 active:bg-accent/50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCommunitySelection(com.id)}
                          className="size-4 shrink-0 accent-brand-accent"
                        />
                        <span className="truncate text-foreground">
                          {com.name}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="upload-description"
                className="text-sm font-medium text-foreground"
              >
                Summary (optional)
              </label>
              <Textarea
                id="upload-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Briefly describe what topics, derivations, or solved examples are included..."
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="upload-file"
                className="text-sm font-medium text-foreground"
              >
                Study material file (PDF, DOCX, PPTX, PNG, JPG)
              </label>

              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDraggingFile(true)
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => void handleFileDrop(e)}
                className={cn(
                  'rounded-xl border-2 border-dashed bg-background p-4 transition-colors sm:p-5',
                  isDraggingFile
                    ? 'border-brand-accent bg-brand-accent-subtle/40'
                    : 'border-input',
                )}
              >
                <input
                  ref={fileInputRef}
                  id="upload-file"
                  type="file"
                  accept={MOBILE_FRIENDLY_ACCEPT}
                  onChange={handleFileChange}
                  className="visually-hidden"
                  required={!selectedFile}
                />

                <div className="flex flex-col items-center gap-3 text-center">
                  <span className="flex size-11 items-center justify-center rounded-xl border border-border bg-card text-brand-accent-text">
                    <UploadCloud className="size-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      Choose a document or photo from your device
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Supports PDF, Word (.docx), PowerPoint (.pptx), PNG &amp; JPG up to{' '}
                      {env.maxUploadSizeMb} MB
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto"
                  >
                    <UploadCloud className="size-4" aria-hidden="true" />
                    <span>{selectedFile ? 'Choose Different File' : 'Browse Files or Photos'}</span>
                  </Button>
                </div>
              </div>

              {selectedFile ? (
                <div className="space-y-3 rounded-xl border border-brand-accent-border bg-brand-accent-subtle/35 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-brand-accent-text">
                        {verifiedMimeType.startsWith('image/') ? (
                          <ImageIcon className="size-4" aria-hidden="true" />
                        ) : (
                          <FileText className="size-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {selectedFile.name}
                        </p>
                        <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="font-mono font-semibold text-brand-accent-text">
                            {getFileExtensionLabel(verifiedMimeType, selectedFile.name)}
                          </span>
                          <span>· {formatFileSize(selectedFile.size)}</span>
                          <span className="inline-flex items-center gap-1 text-brand-accent-text">
                            <CheckCircle2 className="size-3" aria-hidden="true" />
                            Verified
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {verifiedMimeType === 'application/pdf' && localPreviewUrl ? (
                        <Button asChild type="button" variant="outline" size="sm">
                          <a
                            href={localPreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                            <span>Preview PDF</span>
                          </a>
                        </Button>
                      ) : null}

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={clearSelectedFile}
                        aria-label="Remove selected file"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {verifiedMimeType.startsWith('image/') && localPreviewUrl ? (
                    <img
                      src={localPreviewUrl}
                      alt={`Preview of ${selectedFile.name}`}
                      decoding="async"
                      className="max-h-56 w-full rounded-lg border border-border bg-background object-contain"
                    />
                  ) : null}
                </div>
              ) : null}

              {fileError ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fileError}
                </p>
              ) : null}
            </div>

            {uploading ? (
              <div
                role="status"
                aria-live="polite"
                className="space-y-2 rounded-xl border border-brand-accent-border bg-brand-accent-subtle/35 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-foreground">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-3.5 animate-spin text-brand-accent-text" aria-hidden="true" />
                    <span>{uploadProgress.label || 'Uploading study material...'}</span>
                  </span>
                  <span className="font-mono text-brand-accent-text">
                    {uploadProgress.percent}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadProgress.percent}
                  className="h-2 w-full overflow-hidden rounded-full bg-background"
                >
                  <div
                    className="h-full rounded-full bg-brand-accent transition-[width] duration-300"
                    style={{ width: `${uploadProgress.percent}%` }}
                  />
                </div>
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <Link to="/dashboard">Cancel</Link>
              </Button>
              <Button
                type="submit"
                variant="accent"
                className="w-full sm:w-auto"
                disabled={
                  uploading || !selectedFile || !activeCurriculumSubjectId
                }
              >
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Uploading ({uploadProgress.percent}%)...</span>
                  </>
                ) : (
                  <span>Upload Study Material</span>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
