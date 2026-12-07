import {
  Activity,
  ArrowRight,
  BookOpen,
  ClipboardList,
  Compass,
  FileArchive,
  FileText,
  FlaskConical,
  GitPullRequest,
  GraduationCap,
  HelpCircle,
  Loader2,
  NotebookPen,
  Sigma,
  TrendingUp,
  UploadCloud,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SpotlightOverlay,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'

const CATEGORY_ROUTE_MAP: Record<string, string> = {
  pyqs: '/dashboard/pyqs',
  assignments: '/dashboard/assignments',
  practicals: '/dashboard/practicals',
}

function getCategoryIcon(slug: string) {
  switch (slug) {
    case 'notes':
    case 'revision-material':
      return NotebookPen
    case 'pyqs':
    case 'question-banks':
      return FileArchive
    case 'assignments':
      return ClipboardList
    case 'practicals':
      return FlaskConical
    case 'formula-sheets':
      return Sigma
    case 'viva-questions':
      return HelpCircle
    default:
      return FileText
  }
}

export function DashboardHomePage() {
  const { user } = useAuth()
  const { profile, catalog, materials, requests, loading, searchQuery } =
    useDashboard()

  const displayName = profile?.fullName || user?.email?.split('@')[0] || 'Student'
  const normalizedQuery = searchQuery.trim().toLowerCase()

  const matchingMaterials = useMemo(() => {
    if (!normalizedQuery) return materials
    return materials.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.subjectName.toLowerCase().includes(normalizedQuery) ||
        item.subjectCode.toLowerCase().includes(normalizedQuery) ||
        item.categoryLabel.toLowerCase().includes(normalizedQuery) ||
        item.uploaderName.toLowerCase().includes(normalizedQuery),
    )
  }, [materials, normalizedQuery])

  const activeSubjects = useMemo(() => {
    if (profile?.semesterId) {
      const scoped = catalog.curriculumSubjects.filter(
        (cs) => cs.semesterId === profile.semesterId,
      )
      if (scoped.length > 0) {
        return scoped.map((cs) => ({
          id: cs.id,
          subjectId: cs.subjectId,
          code: cs.subjectCode,
          name: cs.subjectName,
          isDemo: cs.isDemo,
        }))
      }
    }

    if (profile?.branchId && profile.currentSemester) {
      const semIds = catalog.semesters
        .filter(
          (s) =>
            s.branchId === profile.branchId &&
            s.semesterNumber === profile.currentSemester,
        )
        .map((s) => s.id)
      const scoped = catalog.curriculumSubjects.filter((cs) =>
        semIds.includes(cs.semesterId),
      )
      if (scoped.length > 0) {
        return scoped.map((cs) => ({
          id: cs.id,
          subjectId: cs.subjectId,
          code: cs.subjectCode,
          name: cs.subjectName,
          isDemo: cs.isDemo,
        }))
      }
    }

    return catalog.subjects.slice(0, 6).map((sub) => ({
      id: sub.id,
      subjectId: sub.id,
      code: sub.code,
      name: sub.name,
      isDemo: sub.isDemo,
    }))
  }, [
    catalog.curriculumSubjects,
    catalog.semesters,
    catalog.subjects,
    profile,
  ])

  const quickCategories = useMemo(
    () =>
      catalog.resourceCategories.slice(0, 6).map((cat) => ({
        id: cat.id,
        slug: cat.slug,
        label: cat.name,
        subtitle: cat.description ?? `Browse ${cat.name.toLowerCase()}`,
        to:
          CATEGORY_ROUTE_MAP[cat.slug] ??
          `/dashboard/explore?category=${cat.slug}`,
        icon: getCategoryIcon(cat.slug),
      })),
    [catalog.resourceCategories],
  )

  const recentMaterials = useMemo(
    () => matchingMaterials.slice(0, 6),
    [matchingMaterials],
  )

  const trendingMaterials = useMemo(
    () =>
      [...matchingMaterials]
        .sort(
          (a, b) =>
            b.upvoteCount + b.downloadCount - (a.upvoteCount + a.downloadCount),
        )
        .slice(0, 3),
    [matchingMaterials],
  )

  const openRequests = useMemo(
    () => requests.filter((r) => r.status === 'open'),
    [requests],
  )

  const recentActivity = useMemo(
    () =>
      materials.slice(0, 5).map((mat) => ({
        id: mat.id,
        actor: mat.uploaderName,
        action: `shared ${mat.categoryLabel.toLowerCase()}`,
        target: mat.title,
        subjectCode: mat.subjectCode,
        timestamp: mat.uploadDateLabel,
      })),
    [materials],
  )

  return (
    <div className="space-y-8">
      <DashboardPageHeader
        eyebrow="Student Workspace"
        title={`Welcome back, ${displayName}`}
        description={
          profile?.collegeName
            ? `Academic resources for ${profile.collegeName}${profile.currentSemester ? ` · Semester ${profile.currentSemester}` : ''}.`
            : 'Complete your academic profile to tailor subjects and communities to your college and semester.'
        }
        actions={
          <>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link to="/dashboard/explore">
                <Compass className="size-4" aria-hidden="true" />
                Explore Resources
              </Link>
            </Button>
            <Button asChild variant="accent" className="w-full sm:w-auto">
              <Link to="/dashboard/upload">
                <UploadCloud className="size-4" aria-hidden="true" />
                Upload Resource
              </Link>
            </Button>
          </>
        }
      />

      <section
        aria-label="Academic profile and quick categories"
        className="grid gap-4 lg:grid-cols-12"
      >
        <Card spotlight spotlightRadius={175} className="lg:col-span-5">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <GraduationCap
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Academic Profile</CardTitle>
              </span>
              <Badge variant={profile?.collegeId ? 'accent' : 'outline'}>
                {profile?.collegeId ? 'Active Profile' : 'Setup Needed'}
              </Badge>
            </div>
            <CardDescription>Campus &amp; semester context</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <dl className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-3">
                <dt className="text-[11px] font-medium text-muted-foreground uppercase">
                  College
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {profile?.collegeName || 'Not selected'}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <dt className="text-[11px] font-medium text-muted-foreground uppercase">
                  Course &amp; Semester
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {profile?.courseShortCode || '—'} ·{' '}
                  {profile?.currentSemester
                    ? `Semester ${profile.currentSemester}`
                    : 'Unset'}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-background p-3 sm:col-span-2">
                <dt className="text-[11px] font-medium text-muted-foreground uppercase">
                  Branch
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {profile?.branchName || 'Not selected yet'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <Link
                to="/dashboard/profile"
                className="inline-flex min-h-11 items-center font-medium text-brand-accent-text [@media(hover:hover)]:hover:underline sm:min-h-0"
              >
                {profile?.collegeId
                  ? 'Edit academic profile →'
                  : 'Complete profile setup →'}
              </Link>
              <Link
                to="/dashboard/communities"
                className="inline-flex min-h-11 items-center text-muted-foreground [@media(hover:hover)]:hover:text-foreground sm:min-h-0"
              >
                My Communities
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card spotlight spotlightRadius={185} className="lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle as="h2">Resource Categories</CardTitle>
              <Badge variant="secondary" className="font-mono">
                {materials.length} total
              </Badge>
            </div>
            <CardDescription>
              Loaded from Supabase — jump directly to notes, PYQs, question banks, and
              practicals.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
            {quickCategories.map((item) => {
              const Icon = item.icon
              const count = materials.filter(
                (r) => r.categoryId === item.id,
              ).length
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group relative isolate overflow-hidden flex min-h-11 items-start justify-between gap-3 rounded-xl border border-border bg-background p-3.5 transition-colors [@media(hover:hover)]:hover:border-foreground/30 [@media(hover:hover)]:hover:bg-accent/40 active:bg-accent/50 sm:p-4"
                >
                  <SpotlightOverlay radius={155} />
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-border bg-card text-brand-accent-text">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono">
                    {count}
                  </Badge>
                </Link>
              )
            })}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="subjects-section-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="subjects-section-heading"
                className="font-heading text-xl font-bold tracking-tight text-foreground"
              >
                Subjects
              </h2>
              {activeSubjects.some((s) => s.isDemo) ? (
                <Badge variant="outline" className="text-[11px]">
                  Demo Curriculum
                </Badge>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              {profile?.branchName && profile.currentSemester
                ? `Semester ${profile.currentSemester} · ${profile.branchName}`
                : 'Database-driven subjects'}
            </p>
          </div>
          <Link
            to="/dashboard/subjects"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent-text hover:underline"
          >
            <span>All subjects</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loading && activeSubjects.length === 0 ? (
          <Card>
            <CardContent className="flex items-center gap-2 p-6 text-xs text-muted-foreground">
              <Loader2
                className="size-4 animate-spin text-brand-accent-text"
                aria-hidden="true"
              />
              <span>Loading subjects from PostgreSQL...</span>
            </CardContent>
          </Card>
        ) : activeSubjects.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {activeSubjects.map((subject) => {
              const count = materials.filter(
                (r) => r.subjectId === subject.subjectId,
              ).length
              return (
                <Link
                  key={subject.id}
                  to={`/dashboard/subjects?code=${subject.code}`}
                  className="relative isolate overflow-hidden flex min-h-11 flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors [@media(hover:hover)]:hover:border-foreground/30 active:bg-accent/40"
                >
                  <SpotlightOverlay radius={155} />
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="accent" className="font-mono text-[11px]">
                        {subject.code}
                      </Badge>
                      <BookOpen
                        className="size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {subject.name}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {count} {count === 1 ? 'material' : 'materials'}
                  </p>
                </Link>
              )
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              No subjects found in the catalog yet.
            </CardContent>
          </Card>
        )}
      </section>

      <section aria-labelledby="recent-resources-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="recent-resources-heading"
              className="font-heading text-xl font-bold tracking-tight text-foreground"
            >
              Recently Uploaded Resources
            </h2>
            <p className="text-xs text-muted-foreground">
              {normalizedQuery
                ? `Filtered by "${searchQuery}"`
                : 'Latest study materials available to you in Supabase'}
            </p>
          </div>
          <Link
            to="/dashboard/explore"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent-text hover:underline"
          >
            <span>Explore all</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <Card>
            <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
              <Loader2
                className="size-4 animate-spin text-brand-accent-text"
                aria-hidden="true"
              />
              <span>Loading study materials...</span>
            </CardContent>
          </Card>
        ) : recentMaterials.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recentMaterials.map((resource, index) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                className={index >= 3 ? 'defer-card' : undefined}
              />
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="space-y-3 p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                {normalizedQuery
                  ? `No materials match "${searchQuery}".`
                  : 'No study materials uploaded yet.'}
              </p>
              <Button asChild variant="accent" size="sm">
                <Link to="/dashboard/upload">Upload First Study Material</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </section>

      {trendingMaterials.length > 0 ? (
        <section
          aria-labelledby="trending-resources-heading"
          className="space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp
                className="size-4 text-brand-accent-text"
                aria-hidden="true"
              />
              <h2
                id="trending-resources-heading"
                className="font-heading text-xl font-bold tracking-tight text-foreground"
              >
                Popular Resources
              </h2>
            </div>
            <Link
              to="/dashboard/pyqs"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent-text hover:underline"
            >
              <span>View PYQ library</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {trendingMaterials.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        </section>
      ) : null}

      <section
        aria-label="Community requests and activity"
        className="grid gap-4 lg:grid-cols-12"
      >
        <Card spotlight spotlightRadius={180} className="lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <GitPullRequest
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Community Material Requests</CardTitle>
              </span>
              <Link
                to="/dashboard/requests"
                className="text-xs font-medium text-brand-accent-text hover:underline"
              >
                All requests →
              </Link>
            </div>
            <CardDescription>Open peer requests ready to be fulfilled</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {openRequests.length > 0 ? (
              openRequests.slice(0, 3).map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="accent" className="font-mono text-[11px]">
                        {req.subjectCode}
                      </Badge>
                      <Badge variant="secondary">{req.categoryLabel}</Badge>
                      <Badge variant="outline">{req.status}</Badge>
                    </div>
                    <p className="text-sm font-medium text-foreground">{req.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {req.requesterName} · {req.postedDateLabel}
                    </p>
                  </div>

                  <Button asChild variant="outline" size="sm" className="w-full shrink-0 sm:w-auto">
                    <Link to={`/dashboard/upload?requestId=${req.id}`}>
                      Fulfill
                    </Link>
                  </Button>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-border bg-background p-5 text-center text-xs text-muted-foreground">
                No open peer requests right now.{' '}
                <Link
                  to="/dashboard/requests"
                  className="font-medium text-brand-accent-text hover:underline"
                >
                  Post a request
                </Link>
                .
              </div>
            )}
          </CardContent>
        </Card>

        <Card spotlight spotlightRadius={175} className="lg:col-span-5">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <Activity
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Recent Community Activity</CardTitle>
              </span>
            </div>
            <CardDescription>Latest uploads across campus subjects</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivity.length > 0 ? (
              <ul className="divide-y divide-border">
                {recentActivity.map((entry) => (
                  <li key={entry.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-xs leading-relaxed text-foreground">
                      <span className="font-semibold">{entry.actor}</span>{' '}
                      {entry.action}{' '}
                      <span className="font-medium text-brand-accent-text">
                        {entry.target}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      <span className="font-mono">{entry.subjectCode}</span> ·{' '}
                      {entry.timestamp}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Activity will appear here as students upload notes and PYQs.
              </p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
