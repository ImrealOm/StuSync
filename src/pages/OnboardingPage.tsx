import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  GraduationCap,
  Loader2,
  LogOut,
  PlusCircle,
  RefreshCw,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageContainer } from '@/components/layout'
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
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import {
  fetchAcademicEntityRequests,
  submitAcademicEntityRequest,
  useAcademicHierarchy,
} from '@/features/hierarchy'
import { updateStudentProfile } from '@/features/profile'
import { formatSupabaseError } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import type { AcademicEntityRequest } from '@/types/academic'
import type { AcademicEntityTypeDb } from '@/types/database'

const STEPS = [
  { number: 1, label: 'College' },
  { number: 2, label: 'Degree Course' },
  { number: 3, label: 'Branch' },
  { number: 4, label: 'Semester' },
  { number: 5, label: 'Confirm' },
] as const

type StepNumber = (typeof STEPS)[number]['number']

function getEntityRequestTypeForStep(step: StepNumber): AcademicEntityTypeDb | null {
  switch (step) {
    case 1:
      return 'college'
    case 2:
      return 'course'
    case 3:
      return 'branch'
    case 4:
      return 'semester'
    case 5:
      return null
  }
}

export function OnboardingPage() {
  const { user, profile, setProfileState, signOut } = useAuth()
  const {
    catalog,
    loading: catalogLoading,
    error: catalogError,
    reload: reloadCatalog,
  } = useAcademicHierarchy()
  const navigate = useNavigate()

  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState<StepNumber>(1)

  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [collegeId, setCollegeId] = useState(profile?.collegeId ?? '')
  const [courseId, setCourseId] = useState(profile?.courseId ?? '')
  const [branchId, setBranchId] = useState(profile?.branchId ?? '')
  const [semesterId, setSemesterId] = useState(profile?.semesterId ?? '')
  const [semesterNumberOverride, setSemesterNumberOverride] = useState<number | null>(
    profile?.currentSemester ?? null,
  )
  const [graduationYear, setGraduationYear] = useState(
    profile?.graduationYear ? String(profile.graduationYear) : '',
  )
  const [bio, setBio] = useState(profile?.bio ?? '')

  const [stepError, setStepError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Missing academic entity request state
  const [showRequestForm, setShowRequestForm] = useState(false)
  const [reqName, setReqName] = useState('')
  const [reqCode, setReqCode] = useState('')
  const [reqReason, setReqReason] = useState('')
  const [submittingReq, setSubmittingReq] = useState(false)
  const [reqError, setReqError] = useState<string | null>(null)
  const [reqSuccess, setReqSuccess] = useState<string | null>(null)
  const [entityRequests, setEntityRequests] = useState<AcademicEntityRequest[]>([])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    fetchAcademicEntityRequests(user.id)
      .then((rows) => {
        if (!cancelled) setEntityRequests(rows)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [user])

  // Cascading selections derived purely from live Supabase rows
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

  const selectedCollege = useMemo(
    () => catalog.colleges.find((c) => c.id === activeCollegeId) ?? null,
    [activeCollegeId, catalog.colleges],
  )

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

  const selectedCourse = useMemo(
    () => availableCourses.find((c) => c.id === activeCourseId) ?? null,
    [activeCourseId, availableCourses],
  )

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

  const selectedBranch = useMemo(
    () => availableBranches.find((b) => b.id === activeBranchId) ?? null,
    [activeBranchId, availableBranches],
  )

  // Selecting a course filters semesters within its branches and duration_semesters
  const availableSemesters = useMemo(() => {
    const branchIdsInCourse = new Set(availableBranches.map((b) => b.id))
    const maxSem = selectedCourse?.durationSemesters ?? 16
    const branchSpecific = catalog.semesters.filter(
      (s) => s.branchId === activeBranchId && s.semesterNumber <= maxSem,
    )
    if (branchSpecific.length > 0) {
      return branchSpecific
    }
    return catalog.semesters.filter(
      (s) => branchIdsInCourse.has(s.branchId) && s.semesterNumber <= maxSem,
    )
  }, [activeBranchId, availableBranches, catalog.semesters, selectedCourse])

  const activeSemester = useMemo(() => {
    if (semesterId && availableSemesters.some((s) => s.id === semesterId)) {
      return availableSemesters.find((s) => s.id === semesterId) ?? null
    }
    if (
      profile?.semesterId &&
      availableSemesters.some((s) => s.id === profile.semesterId)
    ) {
      return availableSemesters.find((s) => s.id === profile.semesterId) ?? null
    }
    return availableSemesters[0] ?? null
  }, [availableSemesters, profile, semesterId])

  const resolvedSemesterNumber =
    activeSemester?.semesterNumber ?? semesterNumberOverride ?? 1
  const resolvedFullName =
    fullName ||
    profile?.fullName ||
    user?.email?.split('@')[0] ||
    'Student'

  const goToStep = (nextStep: StepNumber) => {
    setStepError(null)
    setShowRequestForm(false)
    setReqError(null)
    setReqSuccess(null)
    setStep(nextStep)
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus()
    })
  }

  const handleNextStep = () => {
    setStepError(null)
    if (step === 1 && !activeCollegeId) {
      setStepError('Select a college or submit a request to add yours.')
      return
    }
    if (step === 2 && !activeCourseId) {
      setStepError('Select a degree course under this college or request one.')
      return
    }
    if (step === 3 && !activeBranchId) {
      setStepError('Select a branch under this course or request one.')
      return
    }
    if (step === 4 && !activeSemester && !resolvedSemesterNumber) {
      setStepError('Select your current semester before continuing.')
      return
    }
    if (step < 5) {
      goToStep((step + 1) as StepNumber)
    }
  }

  const handleSubmitEntityRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    const entityType = getEntityRequestTypeForStep(step)
    if (!entityType) return

    setReqError(null)
    setReqSuccess(null)

    if (reqName.trim().length < 2) {
      setReqError('Please enter the name or label (at least 2 characters).')
      return
    }

    let parentId: string | null = null
    if (entityType === 'course') parentId = activeCollegeId || null
    if (entityType === 'branch') parentId = activeCourseId || null
    if (entityType === 'semester') parentId = activeBranchId || null

    const cleanedCode = reqCode.trim()
    setSubmittingReq(true)
    try {
      const created = await submitAcademicEntityRequest({
        requesterId: user.id,
        entityType,
        parentId,
        proposedData: {
          name: reqName.trim(),
          title: reqName.trim(),
          label: reqName.trim(),
          slug: reqName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-'),
          ...(cleanedCode
            ? { short_code: cleanedCode, code: cleanedCode }
            : {}),
        },
        reason: reqReason.trim() || undefined,
      })
      setEntityRequests((prev) => [created, ...prev])
      setReqName('')
      setReqCode('')
      setReqReason('')
      setShowRequestForm(false)
      setReqSuccess(
        `Request for "${created.entityType}" submitted to moderators for approval.`,
      )
    } catch (err) {
      setReqError(formatSupabaseError(err, 'Failed to submit academic request.'))
    } finally {
      setSubmittingReq(false)
    }
  }

  const handleConfirmProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || saving) return
    setStepError(null)

    if (resolvedFullName.trim().length < 2) {
      setStepError('Full name must be at least 2 characters.')
      return
    }
    if (!activeCollegeId || !activeCourseId || !activeBranchId) {
      setStepError(
        'Please complete College, Degree Course, and Branch selection before saving.',
      )
      return
    }

    const parsedYear = graduationYear.trim()
      ? Number(graduationYear.trim())
      : null
    if (
      parsedYear !== null &&
      (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100)
    ) {
      setStepError('Graduation year must be between 2000 and 2100.')
      return
    }

    setSaving(true)
    try {
      const updated = await updateStudentProfile(user.id, {
        fullName: resolvedFullName,
        collegeId: activeCollegeId,
        courseId: activeCourseId,
        branchId: activeBranchId,
        semesterId: activeSemester?.id ?? null,
        currentSemester: resolvedSemesterNumber,
        graduationYear: parsedYear,
        bio: bio.trim() || null,
      })
      setProfileState(updated)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setStepError(
        formatSupabaseError(err, 'Unable to save your academic profile.'),
      )
    } finally {
      setSaving(false)
    }
  }

  const currentRequestEntityType = getEntityRequestTypeForStep(step)

  return (
    <PageContainer
      eyebrow="Academic Onboarding"
      title="Set Up Your Student Profile"
      description="Complete these 5 quick steps to tailor subjects, peer requests, and campus communities to your academic hierarchy."
      actions={
        <Button type="button" variant="outline" onClick={() => void signOut()}>
          <LogOut className="size-4" aria-hidden="true" />
          <span>Sign Out</span>
        </Button>
      }
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <nav aria-label="Onboarding progress">
          <div className="space-y-2 sm:hidden">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-brand-accent-text">
                Step {step} of {STEPS.length}
              </span>
              <span className="font-medium text-foreground">
                {STEPS[step - 1].label}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
              {STEPS.map((item) => (
                <span
                  key={item.number}
                  className={cn(
                    'h-2 rounded-full transition-colors',
                    item.number <= step
                      ? 'bg-brand-accent'
                      : 'bg-border',
                  )}
                />
              ))}
            </div>
          </div>

          <ol className="hidden grid-cols-5 gap-2 sm:grid">
            {STEPS.map((item) => {
              const isDone = item.number < step
              const isCurrent = item.number === step
              return (
                <li
                  key={item.number}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'flex flex-col gap-1 rounded-xl border px-3 py-2 text-xs transition-colors',
                    isCurrent
                      ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text font-semibold'
                      : isDone
                        ? 'border-border bg-card text-foreground'
                        : 'border-border/70 bg-background text-muted-foreground',
                  )}
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                    {isDone ? (
                      <Check className="size-3 text-brand-accent-text" aria-hidden="true" />
                    ) : null}
                    Step {item.number}
                  </span>
                  <span className="truncate">{item.label}</span>
                </li>
              )
            })}
          </ol>
        </nav>

        {catalogError ? (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5 text-xs">
              <div className="flex items-start gap-2.5 text-destructive">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{catalogError}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void reloadCatalog()}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <GraduationCap
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle
                  as="h2"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="focus:outline-none"
                >
                  Step {step} of 5: {STEPS[step - 1].label}
                </CardTitle>
              </span>
              <Badge variant="accent">Live Supabase Catalog</Badge>
            </div>
            <CardDescription>
              {step === 1
                ? 'Choose your college or university from PostgreSQL.'
                : step === 2
                  ? `Showing degree courses offered at ${selectedCollege?.name ?? 'your college'}.`
                  : step === 3
                    ? `Showing branches under ${selectedCourse?.shortCode ?? 'selected course'}.`
                    : step === 4
                      ? `Select your active semester for ${selectedCourse?.shortCode ?? 'course'}${selectedBranch ? ` · ${selectedBranch.shortCode}` : ''}.`
                      : 'Review your selections and save your academic profile to open your dashboard.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {catalogLoading ? (
              <div
                role="status"
                className="flex items-center justify-center gap-2.5 py-8 text-sm text-muted-foreground"
              >
                <Loader2
                  className="size-4 animate-spin text-brand-accent-text"
                  aria-hidden="true"
                />
                <span>Loading academic hierarchy from Supabase...</span>
              </div>
            ) : (
              <>
                {stepError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-foreground"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                    <span>{stepError}</span>
                  </div>
                ) : null}

                {reqSuccess ? (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-3.5 text-xs text-brand-accent-text"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{reqSuccess}</span>
                  </div>
                ) : null}

                {step === 1 ? (
                  <div className="space-y-3">
                    <label
                      htmlFor="onboarding-college"
                      className="block text-sm font-medium text-foreground"
                    >
                      College or University
                    </label>
                    <Select
                      id="onboarding-college"
                      value={activeCollegeId}
                      onChange={(e) => {
                        setCollegeId(e.target.value)
                        setCourseId('')
                        setBranchId('')
                        setSemesterId('')
                      }}
                    >
                      {catalog.colleges.length === 0 ? (
                        <option value="">No colleges available</option>
                      ) : (
                        catalog.colleges.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.shortCode})
                            {c.city ? ` — ${c.city}` : ''}
                            {c.isDemo ? ' [Demo]' : ''}
                          </option>
                        ))
                      )}
                    </Select>
                  </div>
                ) : null}

                {step === 2 ? (
                  <div className="space-y-3">
                    <label
                      htmlFor="onboarding-course"
                      className="block text-sm font-medium text-foreground"
                    >
                      Degree Course
                    </label>
                    <Select
                      id="onboarding-course"
                      value={activeCourseId}
                      onChange={(e) => {
                        setCourseId(e.target.value)
                        setBranchId('')
                        setSemesterId('')
                      }}
                    >
                      {availableCourses.length === 0 ? (
                        <option value="">
                          No courses found for selected college
                        </option>
                      ) : (
                        availableCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.shortCode} · {c.name} ({c.durationSemesters}{' '}
                            semesters)
                          </option>
                        ))
                      )}
                    </Select>
                  </div>
                ) : null}

                {step === 3 ? (
                  <div className="space-y-3">
                    <label
                      htmlFor="onboarding-branch"
                      className="block text-sm font-medium text-foreground"
                    >
                      Academic Branch / Department
                    </label>
                    <Select
                      id="onboarding-branch"
                      value={activeBranchId}
                      onChange={(e) => {
                        setBranchId(e.target.value)
                        setSemesterId('')
                      }}
                    >
                      {availableBranches.length === 0 ? (
                        <option value="">
                          No branches found for selected course
                        </option>
                      ) : (
                        availableBranches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.shortCode} · {b.name}
                          </option>
                        ))
                      )}
                    </Select>
                  </div>
                ) : null}

                {step === 4 ? (
                  <div className="space-y-3">
                    <label
                      htmlFor="onboarding-semester"
                      className="block text-sm font-medium text-foreground"
                    >
                      Current Semester
                    </label>
                    {availableSemesters.length > 0 ? (
                      <Select
                        id="onboarding-semester"
                        value={activeSemester?.id ?? ''}
                        onChange={(e) => setSemesterId(e.target.value)}
                      >
                        {availableSemesters.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Select
                        id="onboarding-semester"
                        value={String(resolvedSemesterNumber)}
                        onChange={(e) =>
                          setSemesterNumberOverride(Number(e.target.value))
                        }
                      >
                        {Array.from(
                          { length: selectedCourse?.durationSemesters ?? 8 },
                          (_, i) => i + 1,
                        ).map((num) => (
                          <option key={num} value={String(num)}>
                            Semester {num}
                          </option>
                        ))}
                      </Select>
                    )}
                  </div>
                ) : null}

                {step === 5 ? (
                  <form onSubmit={handleConfirmProfile} className="space-y-4">
                    <dl className="grid gap-2.5 rounded-xl border border-border bg-background p-4 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="font-medium text-muted-foreground uppercase">
                          College
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {selectedCollege?.name ?? '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-muted-foreground uppercase">
                          Degree Course
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {selectedCourse
                            ? `${selectedCourse.shortCode} · ${selectedCourse.name}`
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-muted-foreground uppercase">
                          Branch
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {selectedBranch
                            ? `${selectedBranch.shortCode} · ${selectedBranch.name}`
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-muted-foreground uppercase">
                          Semester
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {activeSemester?.label ??
                            `Semester ${resolvedSemesterNumber}`}
                        </dd>
                      </div>
                    </dl>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <InputField
                        label="Full name"
                        name="full_name"
                        autoComplete="name"
                        value={resolvedFullName}
                        onChange={(e) => setFullName(e.target.value)}
                        minLength={2}
                        required
                      />
                      <InputField
                        label="Graduation year (optional)"
                        name="graduation_year"
                        type="number"
                        inputMode="numeric"
                        min={2000}
                        max={2100}
                        placeholder="e.g., 2029"
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(e.target.value)}
                      />
                    </div>

                    <InputField
                      label="Short bio (optional)"
                      name="bio"
                      placeholder="Interests, clubs, or study focus"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                    />

                    <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => goToStep(4)}
                        className="w-full sm:w-auto"
                      >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        <span>Back</span>
                      </Button>

                      <Button
                        type="submit"
                        variant="accent"
                        disabled={saving}
                        className="w-full sm:w-auto"
                      >
                        {saving ? (
                          <>
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Saving Academic Profile...</span>
                          </>
                        ) : (
                          <span>Confirm Profile &amp; Continue</span>
                        )}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowRequestForm((v) => !v)}
                        className="inline-flex min-h-11 items-center gap-1.5 text-start text-xs font-medium text-brand-accent-text [@media(hover:hover)]:hover:underline cursor-pointer sm:min-h-8"
                      >
                        <PlusCircle className="size-3.5" aria-hidden="true" />
                        <span>
                          {showRequestForm
                            ? 'Hide request form'
                            : `Can't find your ${currentRequestEntityType}? Request to add it`}
                        </span>
                      </button>
                    </div>

                    {showRequestForm ? (
                      <form
                        onSubmit={handleSubmitEntityRequest}
                        className="space-y-3 rounded-xl border border-border bg-background p-4"
                      >
                        <p className="text-xs font-semibold text-foreground capitalize">
                          Request New {currentRequestEntityType}
                        </p>
                        {reqError ? (
                          <p role="alert" className="text-xs text-destructive">
                            {reqError}
                          </p>
                        ) : null}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <InputField
                            label="Name / Label"
                            name="request_entity_name"
                            value={reqName}
                            onChange={(e) => setReqName(e.target.value)}
                            placeholder={`e.g., ${
                              step === 1
                                ? 'COEP Technological University'
                                : step === 2
                                  ? 'B.E. Honours'
                                  : step === 3
                                    ? 'Robotics Engineering'
                                    : 'Semester 9'
                            }`}
                            required
                          />
                          <InputField
                            label="Short code (optional)"
                            name="request_entity_code"
                            value={reqCode}
                            onChange={(e) => setReqCode(e.target.value)}
                            placeholder="e.g., COEP / BE / ROBO"
                          />
                        </div>
                        <InputField
                          label="Notes / reference (optional)"
                          name="request_entity_reason"
                          value={reqReason}
                          onChange={(e) => setReqReason(e.target.value)}
                          placeholder="City, department link, or syllabus context"
                        />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          disabled={submittingReq}
                        >
                          {submittingReq
                            ? 'Submitting Request...'
                            : 'Submit Request to Moderators'}
                        </Button>
                      </form>
                    ) : null}

                    <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={step === 1}
                        onClick={() => goToStep((step - 1) as StepNumber)}
                        className="w-full sm:w-auto"
                      >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        <span>Previous</span>
                      </Button>

                      <Button
                        type="button"
                        variant="accent"
                        onClick={handleNextStep}
                        className="w-full sm:w-auto"
                      >
                        <span>Next Step</span>
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                )}

                {entityRequests.length > 0 ? (
                  <div className="space-y-2 border-t border-border pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Your Submitted Hierarchy Requests
                    </p>
                    {entityRequests.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <span className="capitalize text-foreground">
                          {item.entityType} ·{' '}
                          {typeof item.proposedData === 'object' &&
                          item.proposedData !== null &&
                          !Array.isArray(item.proposedData)
                            ? String(item.proposedData.name ?? item.id)
                            : item.id}
                        </span>
                        <Badge
                          variant={
                            item.status === 'approved' ? 'accent' : 'outline'
                          }
                        >
                          {item.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
