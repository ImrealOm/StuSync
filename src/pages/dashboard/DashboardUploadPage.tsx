import { AlertTriangle, Loader2, Plus, UploadCloud } from 'lucide-react'
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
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
} from '@/components/ui'
import { env } from '@/config/env'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { formatFileSize, validateUploadFileSignature } from '@/features/materials'
import { formatSupabaseError } from '@/lib/supabase'
import type { ResourceVisibilityDb } from '@/types/database'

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
  const [fileError, setFileError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [proposalSuccess, setProposalSuccess] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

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

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setFileError(null)
    const file = event.target.files?.[0] ?? null
    if (!file) {
      setSelectedFile(null)
      return
    }
    const validation = await validateUploadFileSignature(file)
    if (!validation.valid) {
      setFileError(validation.error)
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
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

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-college"
                  className="text-sm font-medium text-foreground"
                >
                  College
                </label>
                <select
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
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {catalog.colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortCode})
                      {c.isDemo ? ' [Demo]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-course"
                  className="text-sm font-medium text-foreground"
                >
                  Course
                </label>
                <select
                  id="upload-course"
                  value={activeCourseId}
                  onChange={(e) => {
                    setCourseId(e.target.value)
                    setBranchId('')
                    setSemesterId('')
                    setCurriculumSubjectId('')
                    setUnitId('UNSET')
                  }}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortCode} · {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-branch"
                  className="text-sm font-medium text-foreground"
                >
                  Branch
                </label>
                <select
                  id="upload-branch"
                  value={activeBranchId}
                  onChange={(e) => {
                    setBranchId(e.target.value)
                    setSemesterId('')
                    setCurriculumSubjectId('')
                    setUnitId('UNSET')
                  }}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {availableBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortCode} · {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-semester"
                  className="text-sm font-medium text-foreground"
                >
                  Semester
                </label>
                <select
                  id="upload-semester"
                  value={activeSemesterId}
                  onChange={(e) => {
                    setSemesterId(e.target.value)
                    setCurriculumSubjectId('')
                    setUnitId('UNSET')
                  }}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {availableSemesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-subject"
                  className="text-sm font-medium text-foreground"
                >
                  Curriculum Subject
                </label>
                <select
                  id="upload-subject"
                  value={activeCurriculumSubjectId}
                  onChange={(e) => {
                    setCurriculumSubjectId(e.target.value)
                    setUnitId('UNSET')
                  }}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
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
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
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
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent-text hover:underline cursor-pointer"
                    >
                      <Plus className="size-3" aria-hidden="true" />
                      <span>
                        {showProposalForm ? 'Cancel' : 'Propose missing unit'}
                      </span>
                    </button>
                  ) : null}
                </div>
                <select
                  id="upload-unit"
                  value={activeUnitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="">Whole subject / No specific unit</option>
                  {availableUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {u.unitNumber} · {u.title}
                    </option>
                  ))}
                </select>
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

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-category"
                  className="text-sm font-medium text-foreground"
                >
                  Category
                </label>
                <select
                  id="upload-category"
                  value={activeCategoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {catalog.resourceCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-visibility"
                  className="text-sm font-medium text-foreground"
                >
                  Visibility
                </label>
                <select
                  id="upload-visibility"
                  value={visibility}
                  onChange={(event) =>
                    setVisibility(event.target.value as ResourceVisibilityDb)
                  }
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="public">Public (All students)</option>
                  <option value="community">Community members only</option>
                  <option value="private">Private (Only me)</option>
                </select>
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
                <div className="grid gap-2 sm:grid-cols-2">
                  {catalog.communities.map((com) => {
                    const checked = selectedCommunityIds.includes(com.id)
                    return (
                      <label
                        key={com.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-2.5 py-2 text-xs hover:bg-accent/50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCommunitySelection(com.id)}
                          className="accent-brand-accent"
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
              <textarea
                id="upload-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Briefly describe what topics, derivations, or solved examples are included..."
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground hover:border-foreground/45 focus-visible:border-ring"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="upload-file"
                className="text-sm font-medium text-foreground"
              >
                Select study material file (PDF, DOCX, PPTX, PNG, JPG)
              </label>
              <input
                id="upload-file"
                type="file"
                accept=".pdf,.docx,.pptx,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="rounded-xl border border-dashed border-input bg-background px-3.5 py-3 text-xs text-muted-foreground file:me-3 file:rounded-lg file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground"
                required
              />
              {selectedFile ? (
                <p className="text-xs text-brand-accent-text">
                  Ready to upload: {selectedFile.name} (
                  {formatFileSize(selectedFile.size)})
                </p>
              ) : null}
              {fileError ? (
                <p role="alert" className="text-xs text-destructive">
                  {fileError}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
              <Button asChild variant="outline">
                <Link to="/dashboard">Cancel</Link>
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={
                  uploading || !selectedFile || !activeCurriculumSubjectId
                }
              >
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Uploading to Supabase...</span>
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
