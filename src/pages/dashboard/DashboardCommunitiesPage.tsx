import { BookOpen, Check, Loader2, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { updateStudentProfile } from '@/features/profile'

export function DashboardCommunitiesPage() {
  const { user, setProfileState } = useAuth()
  const { profile, catalog, materials, loading } = useDashboard()
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const communities = useMemo(() => {
    return catalog.semesters.map((sem) => {
      const branch = catalog.branches.find((b) => b.id === sem.branchId)
      const course = branch
        ? catalog.degreeCourses.find((c) => c.id === branch.degreeCourseId)
        : undefined
      const college = course
        ? catalog.colleges.find((col) => col.id === course.collegeId)
        : undefined
      const subjects = catalog.subjects.filter((s) => s.semesterId === sem.id)
      const materialCount = materials.filter((m) => m.semesterId === sem.id).length

      const isActive =
        profile?.collegeId === college?.id &&
        profile?.degreeCourseId === course?.id &&
        profile?.branchId === branch?.id &&
        profile?.currentSemester === sem.semesterNumber

      return {
        semesterId: sem.id,
        semesterNumber: sem.semesterNumber,
        semesterLabel: sem.label,
        branchId: branch?.id ?? null,
        branchName: branch?.name ?? 'Branch',
        branchShortCode: branch?.shortCode ?? '',
        courseId: course?.id ?? null,
        courseShortCode: course?.shortCode ?? '',
        collegeId: college?.id ?? null,
        collegeName: college?.name ?? 'College',
        subjectCount: subjects.length,
        materialCount,
        isActive,
      }
    })
  }, [catalog, materials, profile])

  const handleSetActiveCommunity = async (com: (typeof communities)[number]) => {
    if (!user || !profile) return
    setUpdatingId(com.semesterId)
    setStatusMessage(null)
    try {
      const updated = await updateStudentProfile(user.id, {
        fullName: profile.fullName,
        collegeId: com.collegeId,
        degreeCourseId: com.courseId,
        branchId: com.branchId,
        currentSemester: com.semesterNumber,
        graduationYear: profile.graduationYear,
      })
      setProfileState(updated)
      setStatusMessage(
        `Switched active community to ${com.collegeName} · ${com.branchShortCode} · ${com.semesterLabel}.`,
      )
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to update community preference.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Campus Communities"
        title="My Communities"
        description="Student-run academic spaces derived from your PostgreSQL hierarchy."
      />

      {statusMessage ? (
        <div
          role="status"
          className="rounded-xl border border-brand-accent-border bg-brand-accent-subtle px-4 py-3 text-xs text-brand-accent-text"
        >
          {statusMessage}
        </div>
      ) : null}

      {loading && communities.length === 0 ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
            <span>Loading campus communities...</span>
          </CardContent>
        </Card>
      ) : communities.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-3">
          {communities.map((com) => (
            <Card key={com.semesterId} interactive className="flex flex-col justify-between">
              <CardHeader>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-[10px] border border-border bg-background text-brand-accent-text">
                    <Users className="size-4" aria-hidden="true" />
                  </span>
                  <Badge variant={com.isActive ? 'accent' : 'outline'}>
                    {com.isActive ? 'Active Community' : 'Available'}
                  </Badge>
                </div>
                <CardTitle as="h2">
                  {com.collegeName} · {com.semesterLabel}
                </CardTitle>
                <p className="text-xs font-medium text-muted-foreground">
                  {com.courseShortCode} · {com.branchName}
                </p>
              </CardHeader>
              <CardContent>
                <CardDescription className="inline-flex items-center gap-1.5">
                  <BookOpen className="size-3.5" aria-hidden="true" />
                  <span>
                    {com.subjectCount} subjects · {com.materialCount}{' '}
                    {com.materialCount === 1 ? 'material' : 'materials'}
                  </span>
                </CardDescription>
              </CardContent>
              <CardFooter>
                <Button
                  variant={com.isActive ? 'outline' : 'accent'}
                  size="sm"
                  className="w-full"
                  disabled={com.isActive || updatingId === com.semesterId}
                  onClick={() => void handleSetActiveCommunity(com)}
                >
                  {com.isActive ? (
                    <>
                      <Check className="size-4" aria-hidden="true" />
                      <span>Active Academic Community</span>
                    </>
                  ) : updatingId === com.semesterId ? (
                    <span>Saving...</span>
                  ) : (
                    <span>Set as My Community</span>
                  )}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No academic communities configured in the database yet.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
