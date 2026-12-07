import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Loader2,
  MapPin,
  UsersRound,
} from 'lucide-react'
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
import { cn } from '@/lib/utils'

export function CommunitiesPage() {
  const { catalog, loading, error } = useAcademicHierarchy()

  const communityCards = useMemo(() => {
    return catalog.communities.map((com) => {
      const college = catalog.colleges.find((c) => c.id === com.collegeId)
      const course = com.courseId
        ? catalog.courses.find((c) => c.id === com.courseId)
        : undefined
      const branch = com.branchId
        ? catalog.branches.find((b) => b.id === com.branchId)
        : undefined
      const semester = com.semesterId
        ? catalog.semesters.find((s) => s.id === com.semesterId)
        : undefined

      const matchingSemesters = semester
        ? [semester]
        : branch
          ? catalog.semesters.filter((s) => s.branchId === branch.id)
          : catalog.semesters

      const semesterIds = new Set(matchingSemesters.map((s) => s.id))
      const linkedSubjects = catalog.curriculumSubjects.filter((cs) =>
        semesterIds.has(cs.semesterId),
      )
      const subjectIds = new Set(linkedSubjects.map((cs) => cs.subjectId))
      const unitCount = catalog.units.filter((u) =>
        subjectIds.has(u.subjectId),
      ).length

      const params = new URLSearchParams()
      params.set('college', com.collegeId)
      if (com.courseId) params.set('course', com.courseId)
      if (com.branchId) params.set('branch', com.branchId)
      if (com.semesterId) params.set('sem', com.semesterId)

      return {
        id: com.id,
        name: com.name,
        description: com.description,
        visibility: com.visibility,
        isDemo: com.isDemo,
        collegeName: college?.name ?? 'Campus',
        scopeBadge:
          [course?.shortCode, branch?.shortCode, semester?.label]
            .filter(Boolean)
            .join(' · ') ||
          college?.shortCode ||
          'Community',
        location: [college?.city, college?.state].filter(Boolean).join(', '),
        subjectCount: subjectIds.size,
        unitCount,
        exploreHref: `/explore?${params.toString()}`,
      }
    })
  }, [catalog])

  return (
    <PageContainer
      eyebrow="Live Campus Directory"
      title="Student Communities"
      description="Campus and branch communities backed by Supabase PostgreSQL — students can join and contribute across any semester."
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
                <p className="font-semibold">
                  Unable to load communities from Supabase
                </p>
                <p className="mt-0.5 text-muted-foreground">{error}</p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {loading ? (
          <Card>
            <CardContent className="flex items-center justify-center gap-2.5 p-10 text-sm text-muted-foreground">
              <Loader2
                className="size-4 animate-spin text-brand-accent-text"
                aria-hidden="true"
              />
              <span>Loading campus communities...</span>
            </CardContent>
          </Card>
        ) : communityCards.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {communityCards.map((com, index) => (
              <Card
                key={com.id}
                interactive
                className={cn(
                  'flex flex-col justify-between',
                  index >= 3 && 'defer-card',
                )}
              >
                <CardHeader>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-[10px] border border-border bg-background text-brand-accent-text">
                      <UsersRound className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {com.isDemo ? (
                        <Badge variant="secondary">Demo</Badge>
                      ) : null}
                      <Badge variant="accent">{com.scopeBadge}</Badge>
                    </div>
                  </div>
                  <CardTitle as="h2">{com.name}</CardTitle>
                  <CardDescription>
                    {com.description ?? `${com.collegeName} community hub`}
                  </CardDescription>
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
                      {com.subjectCount}{' '}
                      {com.subjectCount === 1 ? 'subject' : 'subjects'} ·{' '}
                      {com.unitCount} {com.unitCount === 1 ? 'unit' : 'units'}
                    </span>
                  </p>
                </CardContent>
                <CardFooter className="flex gap-2 border-t border-border pt-4">
                  <Button asChild variant="accent" size="sm" className="w-full">
                    <Link to={com.exploreHref}>
                      <span>Browse Resources</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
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
