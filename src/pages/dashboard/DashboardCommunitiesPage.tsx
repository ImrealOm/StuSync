import {
  BookOpen,
  Check,
  Loader2,
  UploadCloud,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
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
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { cn } from '@/lib/utils'

export function DashboardCommunitiesPage() {
  const {
    profile,
    catalog,
    materials,
    joinedCommunityIds,
    toggleCommunityJoin,
    loading,
  } = useDashboard()

  const [togglingId, setTogglingId] = useState<string | null>(null)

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

      const semIds = new Set(matchingSemesters.map((s) => s.id))
      const linkedSubjects = catalog.curriculumSubjects.filter((cs) =>
        semIds.has(cs.semesterId),
      )
      const subjectCount = new Set(linkedSubjects.map((cs) => cs.subjectId)).size

      const materialCount = materials.filter(
        (m) =>
          m.communities.some((c) => c.id === com.id) ||
          (com.semesterId ? m.semesterId === com.semesterId : false),
      ).length

      const isJoined = joinedCommunityIds.includes(com.id)
      const matchesProfileBranch =
        Boolean(profile?.branchId) && com.branchId === profile?.branchId

      return {
        community: com,
        collegeName: college?.name ?? 'Campus',
        scopeLabel:
          [course?.shortCode, branch?.shortCode, semester?.label]
            .filter(Boolean)
            .join(' · ') ||
          college?.shortCode ||
          'Campus Hub',
        subjectCount,
        materialCount,
        isJoined,
        matchesProfileBranch,
      }
    })
  }, [catalog, joinedCommunityIds, materials, profile])

  const handleToggleMembership = async (
    community: (typeof communityCards)[number]['community'],
  ) => {
    setTogglingId(community.id)
    try {
      await toggleCommunityJoin(community)
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Campus Communities"
        title="Communities"
        description="Join any college or branch community — students can contribute notes and resources even outside their current semester."
      />

      {loading && communityCards.length === 0 ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2
              className="size-4 animate-spin text-brand-accent-text"
              aria-hidden="true"
            />
            <span>Loading campus communities...</span>
          </CardContent>
        </Card>
      ) : communityCards.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {communityCards.map((item, index) => {
            const { community } = item
            const busy = togglingId === community.id
            return (
              <Card
                key={community.id}
                interactive
                className={cn(
                  'flex flex-col justify-between',
                  index >= 3 && 'defer-card',
                )}
              >
                <CardHeader>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-[10px] border border-border bg-background text-brand-accent-text">
                      <Users className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {community.isDemo ? (
                        <Badge variant="secondary">Demo</Badge>
                      ) : null}
                      {item.matchesProfileBranch ? (
                        <Badge variant="outline">Your Branch</Badge>
                      ) : null}
                      <Badge variant={item.isJoined ? 'accent' : 'outline'}>
                        {item.isJoined ? 'Joined' : community.visibility.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                  <CardTitle as="h2">{community.name}</CardTitle>
                  <p className="text-xs font-medium text-muted-foreground">
                    {item.collegeName} · {item.scopeLabel}
                  </p>
                </CardHeader>

                <CardContent className="space-y-2">
                  {community.description ? (
                    <p className="text-xs text-muted-foreground">
                      {community.description}
                    </p>
                  ) : null}
                  <CardDescription className="inline-flex items-center gap-1.5">
                    <BookOpen className="size-3.5" aria-hidden="true" />
                    <span>
                      {item.subjectCount}{' '}
                      {item.subjectCount === 1 ? 'subject' : 'subjects'} ·{' '}
                      {item.materialCount}{' '}
                      {item.materialCount === 1 ? 'resource' : 'resources'}
                    </span>
                  </CardDescription>
                </CardContent>

                <CardFooter className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button
                    variant={item.isJoined ? 'outline' : 'accent'}
                    size="sm"
                    className="flex-1"
                    disabled={busy}
                    onClick={() => void handleToggleMembership(community)}
                  >
                    {busy ? (
                      <span>Updating...</span>
                    ) : item.isJoined ? (
                      <>
                        <Check className="size-4" aria-hidden="true" />
                        <span>Joined</span>
                      </>
                    ) : (
                      <span>Join Community</span>
                    )}
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/dashboard/upload?communityId=${community.id}`}>
                      <UploadCloud className="size-3.5" aria-hidden="true" />
                      <span>Contribute</span>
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
            No academic communities configured in the database yet.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
