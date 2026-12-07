import { BookOpen, Loader2 } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, CardContent } from '@/components/ui'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'
import { cn } from '@/lib/utils'

export function DashboardSubjectsPage() {
  const { profile, catalog, materials, loading } = useDashboard()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedCode = searchParams.get('code') ?? 'ALL'

  const selectSubject = (code: string) => {
    const next = new URLSearchParams(searchParams)
    if (code === 'ALL') {
      next.delete('code')
    } else {
      next.set('code', code)
    }
    setSearchParams(next, { replace: true })
  }

  const branchLabelsBySubjectId = useMemo(() => {
    const semesterToBranch = new Map<string, string>()
    for (const sem of catalog.semesters) {
      const branch = catalog.branches.find((b) => b.id === sem.branchId)
      if (branch) {
        semesterToBranch.set(sem.id, branch.shortCode)
      }
    }

    const result = new Map<string, string[]>()
    for (const cs of catalog.curriculumSubjects) {
      const branchCode = semesterToBranch.get(cs.semesterId)
      if (!branchCode) continue
      const existing = result.get(cs.subjectId) ?? []
      if (!existing.includes(branchCode)) {
        existing.push(branchCode)
        result.set(cs.subjectId, existing)
      }
    }
    return result
  }, [catalog.branches, catalog.curriculumSubjects, catalog.semesters])

  const visibleMaterials =
    selectedCode === 'ALL'
      ? materials
      : materials.filter((item) => item.subjectCode === selectedCode)

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Academic Curriculum"
        title="Subjects"
        description={
          profile?.collegeName
            ? `Browse shared curriculum subjects and unit resources across compatible branches (${profile.collegeName}).`
            : 'Browse database-driven subjects linked across compatible engineering branches.'
        }
        actions={
          catalog.subjects.some((s) => s.isDemo) ? (
            <Badge variant="outline">Demo Curriculum · Editable</Badge>
          ) : undefined
        }
      />

      {loading && catalog.subjects.length === 0 ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2
              className="size-4 animate-spin text-brand-accent-text"
              aria-hidden="true"
            />
            <span>Loading subjects from PostgreSQL...</span>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={() => selectSubject('ALL')}
            className={cn(
              'flex min-h-14 items-center justify-between rounded-xl border p-4 text-start touch-manipulation transition-colors cursor-pointer',
              selectedCode === 'ALL'
                ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                : 'border-border bg-card text-foreground [@media(hover:hover)]:hover:border-foreground/30 active:bg-accent/40',
            )}
          >
            <div>
              <p className="text-sm font-semibold">All Subjects</p>
              <p className="text-xs opacity-80">Combined subject feed</p>
            </div>
            <Badge variant="outline" className="font-mono">
              {materials.length}
            </Badge>
          </button>

          {catalog.subjects.map((subject) => {
            const count = materials.filter(
              (r) => r.subjectId === subject.id,
            ).length
            const unitCount = catalog.units.filter(
              (u) => u.subjectId === subject.id,
            ).length
            const linkedBranches = branchLabelsBySubjectId.get(subject.id) ?? []
            const active = selectedCode === subject.code
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => selectSubject(subject.code)}
                className={cn(
                  'flex min-h-14 flex-col justify-between gap-2 rounded-xl border p-4 text-start touch-manipulation transition-colors cursor-pointer',
                  active
                    ? 'border-brand-accent-border bg-brand-accent-subtle'
                    : 'border-border bg-card [@media(hover:hover)]:hover:border-foreground/30 active:bg-accent/40',
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={active ? 'accent' : 'outline'}
                      className="font-mono"
                    >
                      {subject.code}
                    </Badge>
                    {subject.isDemo ? (
                      <Badge variant="secondary" className="text-[10px]">
                        Demo
                      </Badge>
                    ) : null}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <BookOpen className="size-3.5" aria-hidden="true" />
                    {count}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {subject.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {unitCount} {unitCount === 1 ? 'unit' : 'units'}
                    {subject.credits !== null
                      ? ` · ${subject.credits} ${subject.credits === 1 ? 'credit' : 'credits'}`
                      : ''}
                    {linkedBranches.length > 0
                      ? ` · ${linkedBranches.join(', ')}`
                      : ''}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {visibleMaterials.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleMaterials.map((resource, index) => (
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
            <p className="text-sm text-muted-foreground">
              No materials uploaded for this subject yet.
            </p>
            <Button asChild variant="accent" size="sm">
              <Link to="/dashboard/upload">Upload Study Material</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
