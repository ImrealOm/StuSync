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
import {
  MATERIAL_CATEGORY_OPTIONS,
  formatFileSize,
  validateUploadFile,
} from '@/features/materials'
import { formatSupabaseError } from '@/lib/supabase'
import type { MaterialCategoryDb } from '@/types/database'

function parseInitialCategory(raw: string | null): MaterialCategoryDb {
  if (
    raw === 'notes' ||
    raw === 'pyq' ||
    raw === 'assignment' ||
    raw === 'lab_manual' ||
    raw === 'reference'
  ) {
    return raw
  }
  return 'notes'
}

export function DashboardUploadPage() {
  const {
    profile,
    catalog,
    requests,
    uploadMaterial,
    createUnit,
  } = useDashboard()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const requestId = searchParams.get('requestId') ?? ''
  const targetRequest = useMemo(
    () => requests.find((r) => r.id === requestId && r.status === 'open') ?? null,
    [requestId, requests],
  )

  const [collegeId, setCollegeId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [branchId, setBranchId] = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [unitId, setUnitId] = useState('')

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<MaterialCategoryDb>(() =>
    targetRequest?.category ?? parseInitialCategory(searchParams.get('category')),
  )
  const [academicYear, setAcademicYear] = useState('2026-27')
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  // Optional inline "Add missing unit" flow
  const [showNewUnitForm, setShowNewUnitForm] = useState(false)
  const [newUnitNumber, setNewUnitNumber] = useState('1')
  const [newUnitTitle, setNewUnitTitle] = useState('')
  const [creatingUnit, setCreatingUnit] = useState(false)

  // Resolve cascading defaults without synchronous setState inside useEffect
  const activeCollegeId = useMemo(() => {
    if (collegeId && catalog.colleges.some((c) => c.id === collegeId)) {
      return collegeId
    }
    if (profile?.collegeId && catalog.colleges.some((c) => c.id === profile.collegeId)) {
      return profile.collegeId
    }
    return catalog.colleges[0]?.id ?? ''
  }, [catalog.colleges, collegeId, profile])

  const availableCourses = useMemo(
    () => catalog.degreeCourses.filter((c) => c.collegeId === activeCollegeId),
    [activeCollegeId, catalog.degreeCourses],
  )

  const activeCourseId = useMemo(() => {
    if (courseId && availableCourses.some((c) => c.id === courseId)) {
      return courseId
    }
    if (
      profile?.degreeCourseId &&
      availableCourses.some((c) => c.id === profile.degreeCourseId)
    ) {
      return profile.degreeCourseId
    }
    return availableCourses[0]?.id ?? ''
  }, [availableCourses, courseId, profile])

  const availableBranches = useMemo(
    () => catalog.branches.filter((b) => b.degreeCourseId === activeCourseId),
    [activeCourseId, catalog.branches],
  )

  const activeBranchId = useMemo(() => {
    if (branchId && availableBranches.some((b) => b.id === branchId)) {
      return branchId
    }
    if (profile?.branchId && availableBranches.some((b) => b.id === profile.branchId)) {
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
    return availableSemesters[0]?.id ?? ''
  }, [availableSemesters, semesterId])

  const availableSubjects = useMemo(
    () => catalog.subjects.filter((s) => s.semesterId === activeSemesterId),
    [activeSemesterId, catalog.subjects],
  )

  const activeSubjectId = useMemo(() => {
    if (subjectId && availableSubjects.some((s) => s.id === subjectId)) {
      return subjectId
    }
    if (
      targetRequest &&
      availableSubjects.some((s) => s.id === targetRequest.subjectId)
    ) {
      return targetRequest.subjectId
    }
    return availableSubjects[0]?.id ?? ''
  }, [availableSubjects, subjectId, targetRequest])

  const availableUnits = useMemo(
    () => catalog.units.filter((u) => u.subjectId === activeSubjectId),
    [activeSubjectId, catalog.units],
  )

  const activeUnitId = useMemo(() => {
    if (unitId && availableUnits.some((u) => u.id === unitId)) {
      return unitId
    }
    if (
      targetRequest?.unitId &&
      availableUnits.some((u) => u.id === targetRequest.unitId)
    ) {
      return targetRequest.unitId
    }
    return availableUnits[0]?.id ?? ''
  }, [availableUnits, targetRequest, unitId])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFileError(null)
    const file = event.target.files?.[0] ?? null
    if (!file) {
      setSelectedFile(null)
      return
    }
    const validation = validateUploadFile(file)
    if (!validation.valid) {
      setFileError(validation.error)
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
  }

  const handleCreateUnit = async () => {
    if (!activeSubjectId || creatingUnit) return
    setSubmitError(null)
    const parsedNum = Number(newUnitNumber)
    if (!Number.isInteger(parsedNum) || parsedNum < 0) {
      setSubmitError('Unit number must be a whole number (0 or higher).')
      return
    }
    if (newUnitTitle.trim().length < 2) {
      setSubmitError('Please enter a unit title (at least 2 characters).')
      return
    }

    setCreatingUnit(true)
    try {
      const created = await createUnit({
        subjectId: activeSubjectId,
        unitNumber: parsedNum,
        title: newUnitTitle,
      })
      setUnitId(created.id)
      setNewUnitTitle('')
      setShowNewUnitForm(false)
    } catch (err) {
      setSubmitError(formatSupabaseError(err, 'Could not add unit.'))
    } finally {
      setCreatingUnit(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)

    if (!activeUnitId) {
      setSubmitError('Please select or create a unit before uploading.')
      return
    }
    if (!selectedFile) {
      setFileError('Please choose a PDF, DOCX, PPTX, PNG, or JPG file to upload.')
      return
    }

    setUploading(true)
    try {
      await uploadMaterial({
        unitId: activeUnitId,
        title,
        description,
        category,
        academicYear,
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
        description={`Upload verified notes, PYQs, assignments, or lab manuals directly to Supabase Storage (${env.storageBucket}).`}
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
              <UploadCloud className="size-4 text-brand-accent-text" aria-hidden="true" />
              <CardTitle as="h2">Study Material Details</CardTitle>
            </span>
            <Badge variant="accent">Max {env.maxUploadSizeMb} MB</Badge>
          </div>
          <CardDescription>
            Files are stored in Supabase Storage bucket <code>{env.storageBucket}</code> and
            indexed in PostgreSQL under your selected subject and unit.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {targetRequest ? (
              <div className="rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-3.5 text-xs text-brand-accent-text">
                Fulfilling peer request: <strong>{targetRequest.title}</strong> (
                {targetRequest.subjectCode})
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
                <label htmlFor="upload-college" className="text-sm font-medium text-foreground">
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
                    setSubjectId('')
                    setUnitId('')
                  }}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {catalog.colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="upload-course" className="text-sm font-medium text-foreground">
                  Degree Course
                </label>
                <select
                  id="upload-course"
                  value={activeCourseId}
                  onChange={(e) => {
                    setCourseId(e.target.value)
                    setBranchId('')
                    setSemesterId('')
                    setSubjectId('')
                    setUnitId('')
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
                <label htmlFor="upload-branch" className="text-sm font-medium text-foreground">
                  Branch
                </label>
                <select
                  id="upload-branch"
                  value={activeBranchId}
                  onChange={(e) => {
                    setBranchId(e.target.value)
                    setSemesterId('')
                    setSubjectId('')
                    setUnitId('')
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
                <label htmlFor="upload-semester" className="text-sm font-medium text-foreground">
                  Semester
                </label>
                <select
                  id="upload-semester"
                  value={activeSemesterId}
                  onChange={(e) => {
                    setSemesterId(e.target.value)
                    setSubjectId('')
                    setUnitId('')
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
                <label htmlFor="upload-subject" className="text-sm font-medium text-foreground">
                  Subject
                </label>
                <select
                  id="upload-subject"
                  value={activeSubjectId}
                  onChange={(e) => {
                    setSubjectId(e.target.value)
                    setUnitId('')
                  }}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {availableSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code} · {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="upload-unit" className="text-sm font-medium text-foreground">
                    Unit
                  </label>
                  {activeSubjectId ? (
                    <button
                      type="button"
                      onClick={() => setShowNewUnitForm((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent-text hover:underline cursor-pointer"
                    >
                      <Plus className="size-3" aria-hidden="true" />
                      <span>{showNewUnitForm ? 'Cancel' : 'Add unit'}</span>
                    </button>
                  ) : null}
                </div>
                <select
                  id="upload-unit"
                  value={activeUnitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {availableUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {u.unitNumber} · {u.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showNewUnitForm ? (
              <div className="space-y-3 rounded-xl border border-border bg-background p-4">
                <p className="text-xs font-semibold text-foreground">
                  Add a missing unit to the selected subject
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
                  disabled={creatingUnit}
                  onClick={() => void handleCreateUnit()}
                >
                  {creatingUnit ? 'Adding Unit...' : 'Save Unit'}
                </Button>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="upload-category" className="text-sm font-medium text-foreground">
                  Category
                </label>
                <select
                  id="upload-category"
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as MaterialCategoryDb)
                  }
                  className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {MATERIAL_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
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
              <label htmlFor="upload-file" className="text-sm font-medium text-foreground">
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
                  Ready to upload: {selectedFile.name} ({formatFileSize(selectedFile.size)})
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
              <Button type="submit" variant="accent" disabled={uploading || !selectedFile}>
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
