import { AlertTriangle, CheckCircle2, Loader2, Save } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Button, InputField } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { updateStudentProfile } from '@/features/profile/profileApi'
import { formatSupabaseError } from '@/lib/supabase'

export interface AcademicProfileFormProps {
  submitLabel?: string
  showBio?: boolean
}

/**
 * Shared dependent academic profile editor backed by Supabase PostgreSQL:
 * College -> Course -> Branch -> Semester.
 */
export function AcademicProfileForm({
  submitLabel = 'Save Academic Information',
  showBio = true,
}: AcademicProfileFormProps) {
  const { user, setProfileState } = useAuth()
  const { profile, catalog } = useDashboard()

  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [collegeId, setCollegeId] = useState(profile?.collegeId ?? '')
  const [courseId, setCourseId] = useState(profile?.courseId ?? '')
  const [branchId, setBranchId] = useState(profile?.branchId ?? '')
  const [semesterId, setSemesterId] = useState(profile?.semesterId ?? '')
  const [semesterNumberOverride, setSemesterNumberOverride] = useState<
    number | null
  >(profile?.currentSemester ?? null)
  const [graduationYear, setGraduationYear] = useState(
    profile?.graduationYear ? String(profile.graduationYear) : '',
  )
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const resolvedFullName = fullName || profile?.fullName || ''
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

  const activeCourse = useMemo(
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

  const availableSemesters = useMemo(() => {
    const maxSem = activeCourse?.durationSemesters ?? 16
    const branchIdsInCourse = new Set(availableBranches.map((b) => b.id))
    const branchSpecific = catalog.semesters.filter(
      (s) => s.branchId === activeBranchId && s.semesterNumber <= maxSem,
    )
    if (branchSpecific.length > 0) {
      return branchSpecific
    }
    return catalog.semesters.filter(
      (s) => branchIdsInCourse.has(s.branchId) && s.semesterNumber <= maxSem,
    )
  }, [activeBranchId, activeCourse, availableBranches, catalog.semesters])

  const activeSemester = useMemo(() => {
    if (semesterId && availableSemesters.some((s) => s.id === semesterId)) {
      return availableSemesters.find((s) => s.id === semesterId) ?? null
    }
    if (
      profile?.semesterId &&
      availableSemesters.some((s) => s.id === profile.semesterId)
    ) {
      return (
        availableSemesters.find((s) => s.id === profile.semesterId) ?? null
      )
    }
    if (profile?.currentSemester) {
      const byNum = availableSemesters.find(
        (s) => s.semesterNumber === profile.currentSemester,
      )
      if (byNum) return byNum
    }
    return availableSemesters[0] ?? null
  }, [availableSemesters, profile, semesterId])

  const resolvedSemesterNumber =
    activeSemester?.semesterNumber ?? semesterNumberOverride ?? 1

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    setSaveError(null)
    setSaveSuccess(false)

    if (resolvedFullName.trim().length < 2) {
      setSaveError('Full name must be at least 2 characters.')
      return
    }
    if (!activeCollegeId || !activeCourseId || !activeBranchId) {
      setSaveError('Select College, Course, and Branch before saving.')
      return
    }

    const parsedYear = graduationYear.trim()
      ? Number(graduationYear.trim())
      : null
    if (
      parsedYear !== null &&
      (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100)
    ) {
      setSaveError('Graduation year must be between 2000 and 2100.')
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
      setSaveSuccess(true)
    } catch (err) {
      setSaveError(formatSupabaseError(err, 'Failed to save academic profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {saveError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-foreground"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <span>{saveError}</span>
        </div>
      ) : null}

      {saveSuccess ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-3 text-xs text-brand-accent-text"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>Academic profile saved to Supabase PostgreSQL.</span>
        </div>
      ) : null}

      <InputField
        label="Full name"
        name="full_name"
        autoComplete="name"
        value={resolvedFullName}
        onChange={(e) => setFullName(e.target.value)}
        minLength={2}
        required
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="academic-college"
            className="text-sm font-medium text-foreground"
          >
            College
          </label>
          <select
            id="academic-college"
            value={activeCollegeId}
            onChange={(e) => {
              setCollegeId(e.target.value)
              setCourseId('')
              setBranchId('')
              setSemesterId('')
            }}
            className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">Select college</option>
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
            htmlFor="academic-course"
            className="text-sm font-medium text-foreground"
          >
            Degree Course
          </label>
          <select
            id="academic-course"
            value={activeCourseId}
            onChange={(e) => {
              setCourseId(e.target.value)
              setBranchId('')
              setSemesterId('')
            }}
            className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">Select course</option>
            {availableCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortCode} · {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="academic-branch"
            className="text-sm font-medium text-foreground"
          >
            Branch
          </label>
          <select
            id="academic-branch"
            value={activeBranchId}
            onChange={(e) => {
              setBranchId(e.target.value)
              setSemesterId('')
            }}
            className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">Select branch</option>
            {availableBranches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortCode} · {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="academic-semester"
            className="text-sm font-medium text-foreground"
          >
            Semester
          </label>
          {availableSemesters.length > 0 ? (
            <select
              id="academic-semester"
              value={activeSemester?.id ?? ''}
              onChange={(e) => setSemesterId(e.target.value)}
              className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              {availableSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          ) : (
            <select
              id="academic-semester"
              value={String(resolvedSemesterNumber)}
              onChange={(e) =>
                setSemesterNumberOverride(Number(e.target.value))
              }
              className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              {Array.from(
                { length: activeCourse?.durationSemesters ?? 8 },
                (_, i) => i + 1,
              ).map((num) => (
                <option key={num} value={String(num)}>
                  Semester {num}
                </option>
              ))}
            </select>
          )}
        </div>

        <InputField
          label="Graduation year (optional)"
          name="graduation_year"
          type="number"
          min={2000}
          max={2100}
          placeholder="e.g., 2029"
          value={graduationYear}
          onChange={(e) => setGraduationYear(e.target.value)}
        />

        {showBio ? (
          <InputField
            label="Bio (optional)"
            name="bio"
            placeholder="Year, study interests, or clubs"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        ) : null}
      </div>

      <Button type="submit" variant="accent" disabled={saving}>
        {saving ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Saving...</span>
          </>
        ) : (
          <>
            <Save className="size-4" aria-hidden="true" />
            <span>{submitLabel}</span>
          </>
        )}
      </Button>
    </form>
  )
}
