import { AlertTriangle, ArrowRight, BookOpen, Loader2, MapPin, UsersRound } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '@/components/layout'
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
import { useAcademicHierarchy } from '@/features/hierarchy'

export function CommunitiesPage() {
  const { catalog, loading, error } = useAcademicHierarchy()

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
      const unitsCount = catalog.units.filter((u) =>
        subjects.some((sub) => sub.id === u.subjectId),
      ).length

      return {
        semesterId: sem.id,
        semesterLabel: sem.label,
        branchId: branch?.id ?? '',
        branchName: branch?.name ?? 'Branch',
        branchShortCode: branch?.shortCode ?? '',
        courseId: course?.id ?? '',
        courseShortCode: course?.shortCode ?? '',
        collegeId: college?.id ?? '',
        collegeName: college?.name ?? 'College',
        location: [college?.city, college?.state].filter(Boolean).join(', '),
        subjectCount: subjects.length,
        unitCount: unitsCount,
      }
    })
  }, [catalog])

  return (
    <PageContainer
      eyebrow="Live Campus Directory"
      title="Student Communities"
      description="Campus-scoped peer spaces mapped directly from your PostgreSQL hierarchy (College → Course → Branch → Semester)."
      actions={
        <Button asChild variant="outline">
          <Link to="/explore">Explore All Resources</Link>
        </Button>
      }
    >
      <div className="space-y-6">
        {error ? (
          <Card>
            <CardContent className="flex items-start gap-2.5 p-5 text-xs text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Unable to load communities from Supabase</p>
                <p className="mt-0.5 text-muted-foreground">{error}</p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {loading ? (
          <Card>
            <CardContent className="flex items-center justify-center gap-2.5 p-10 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
              <span>Loading campus communities...</span>
            </CardContent>
          </Card>
        ) : communities.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {communities.map((com) => {
              const exploreHref = `/explore?college=${com.collegeId}&course=${com.courseId}&branch=${com.branchId}&sem=${com.semesterId}`
              return (
                <Card key={com.semesterId} interactive className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex size-9 items-center justify-center rounded-[10px] border border-border bg-background text-brand-accent-text">
                        <UsersRound className="size-4" aria-hidden="true" />
                      </span>
                      <Badge variant="accent">
                        {com.courseShortCode} · {com.branchShortCode}
                      </Badge>
                    </div>
                    <CardTitle as="h2">
                      {com.collegeName} · {com.semesterLabel}
                    </CardTitle>
                    <CardDescription>{com.branchName}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                    {com.location ? (
                      <p className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        <span>{com.location}</span>
                      </p>
                    ) : null}
                    <p className="inline-flex items-center gap-1.5">
                      <BookOpen className="size-3.5" aria-hidden="true" />
                      <span>
                        {com.subjectCount} {com.subjectCount === 1 ? 'subject' : 'subjects'} ·{' '}
                        {com.unitCount} {com.unitCount === 1 ? 'unit' : 'units'}
                      </span>
                    </p>
                  </CardContent>
                  <CardFooter className="flex gap-2 border-t border-border pt-4">
                    <Button asChild variant="accent" size="sm" className="w-full">
                      <Link to={exploreHref}>
                        <span>Browse Resources</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No academic communities found in the database yet.
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  )
}
