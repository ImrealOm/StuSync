import { AlertTriangle, CheckCircle2, GraduationCap, Loader2, Save } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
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
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { updateStudentProfile } from '@/features/profile'
import { formatSupabaseError } from '@/lib/supabase'

export function DashboardProfilePage() {
  const { user, setProfileState } = useAuth()
  const { profile, catalog, materials, bookmarkedIds } = useDashboard()

  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [collegeId, setCollegeId] = useState(profile?.collegeId ?? '')
  const [courseId, setCourseId] = useState(profile?.degreeCourseId ?? '')
  const [branchId, setBranchId] = useState(profile?.branchId ?? '')
  const [currentSemester, setCurrentSemester] = useState(
    profile?.currentSemester ? String(profile.currentSemester) : '1',
  )
  const [graduationYear, setGraduationYear] = useState(
    profile?.graduationYear ? String(profile.graduationYear) : '',
  )
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const resolvedFullName = fullName || profile?.fullName || ''
  const activeCollegeId = useMemo(() => {
    if (collegeId && catalog.colleges.some((c) => c.id === collegeId)) return collegeId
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
    if (courseId && availableCourses.some((c) => c.id === courseId)) return courseId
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
    if (branchId && availableBranches.some((b) => b.id === branchId)) return branchId
    if (profile?.branchId && availableBranches.some((b) => b.id === profile.branchId)) {
      return profile.branchId
    }
    return availableBranches[0]?.id ?? ''
  }, [availableBranches, branchId, profile])

  const myUploads = materials.filter((item) => item.uploaderId === user?.id)
  const totalUpvotesReceived = myUploads.reduce((sum, item) => sum + item.upvoteCount, 0)
  const totalDownloadsReceived = myUploads.reduce(
    (sum, item) => sum + item.downloadCount,
    0,
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    setSaveError(null)
    setSaveSuccess(false)

    const parsedSem = currentSemester ? Number(currentSemester) : null
    if (parsedSem !== null && (!Number.isInteger(parsedSem) || parsedSem < 1 || parsedSem > 16)) {
      setSaveError('Semester must be between 1 and 16.')
      return
    }

    const parsedYear = graduationYear.trim() ? Number(graduationYear.trim()) : null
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
        collegeId: activeCollegeId || null,
        degreeCourseId: activeCourseId || null,
        branchId: activeBranchId || null,
        currentSemester: parsedSem,
        graduationYear: parsedYear,
      })
      setProfileState(updated)
      setSaveSuccess(true)
    } catch (err) {
      setSaveError(formatSupabaseError(err, 'Failed to save profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Account & Academic Context"
        title="Student Profile"
        description="Update your college, degree course, branch, and semester stored in public.profiles."
        actions={
          <Button asChild variant="outline">
            <Link to="/dashboard/settings">Open Settings</Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle as="h2">{profile?.fullName || user?.email || 'Student'}</CardTitle>
                <CardDescription>{user?.email}</CardDescription>
              </div>
              <Badge variant="accent">Supabase Profile</Badge>
            </div>
          </CardHeader>
          <CardContent>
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
                value={resolvedFullName}
                onChange={(e) => setFullName(e.target.value)}
                minLength={2}
                required
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="profile-college" className="text-sm font-medium text-foreground">
                    College
                  </label>
                  <select
                    id="profile-college"
                    value={activeCollegeId}
                    onChange={(e) => {
                      setCollegeId(e.target.value)
                      setCourseId('')
                      setBranchId('')
                    }}
                    className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">Select college</option>
                    {catalog.colleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.shortCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="profile-course" className="text-sm font-medium text-foreground">
                    Degree Course
                  </label>
                  <select
                    id="profile-course"
                    value={activeCourseId}
                    onChange={(e) => {
                      setCourseId(e.target.value)
                      setBranchId('')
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

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="profile-branch" className="text-sm font-medium text-foreground">
                    Branch
                  </label>
                  <select
                    id="profile-branch"
                    value={activeBranchId}
                    onChange={(e) => setBranchId(e.target.value)}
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

                <InputField
                  label="Current semester"
                  name="current_semester"
                  type="number"
                  min={1}
                  max={16}
                  value={currentSemester}
                  onChange={(e) => setCurrentSemester(e.target.value)}
                />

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
              </div>

              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <>
                    <Save className="size-4" aria-hidden="true" />
                    <span>Save Profile</span>
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <GraduationCap className="size-4 text-brand-accent-text" aria-hidden="true" />
              <CardTitle as="h2">Contributor Summary</CardTitle>
            </div>
            <CardDescription>Live totals from your Supabase contributions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
              <span className="text-muted-foreground">My Uploaded Materials</span>
              <Link
                to="/dashboard/uploads"
                className="font-mono font-semibold text-brand-accent-text hover:underline"
              >
                {myUploads.length}
              </Link>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
              <span className="text-muted-foreground">Total Helpful Upvotes</span>
              <span className="font-mono font-semibold text-foreground">
                {totalUpvotesReceived}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
              <span className="text-muted-foreground">Total Peer Downloads</span>
              <span className="font-mono font-semibold text-foreground">
                {totalDownloadsReceived}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
              <span className="text-muted-foreground">Saved Bookmarks</span>
              <Link
                to="/dashboard/bookmarks"
                className="font-mono font-semibold text-brand-accent-text hover:underline"
              >
                {bookmarkedIds.length}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
