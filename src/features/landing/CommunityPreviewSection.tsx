import { ChevronRight, FileText, FolderOpen, GitPullRequest, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, CardContent, Input } from '@/components/ui'
import { cn } from '@/lib/utils'

type PreviewCategory = 'All' | 'Notes' | 'PYQ' | 'Assignments' | 'Lab Manual'

interface PreviewMaterial {
  id: string
  title: string
  unit: string
  category: Exclude<PreviewCategory, 'All'>
  format: string
  authorRole: string
}

const PREVIEW_CATEGORIES: readonly PreviewCategory[] = [
  'All',
  'Notes',
  'PYQ',
  'Assignments',
  'Lab Manual',
]

const SAMPLE_UNITS = [
  { id: 'u1', label: 'Unit 1 · Processes & Threads' },
  { id: 'u2', label: 'Unit 2 · CPU Scheduling & Deadlocks' },
  { id: 'u3', label: 'Unit 3 · Paging & Virtual Memory' },
] as const

const SAMPLE_MATERIALS: readonly PreviewMaterial[] = [
  {
    id: 'm1',
    title: 'Process States, Context Switching & Threads Summary',
    unit: 'Unit 1 · Processes & Threads',
    category: 'Notes',
    format: 'PDF',
    authorRole: 'Senior Batch Contributor',
  },
  {
    id: 'm2',
    title: 'End-Semester Question Paper (Operating Systems)',
    unit: 'Unit 2 · CPU Scheduling & Deadlocks',
    category: 'PYQ',
    format: 'PDF',
    authorRole: 'Student Archive',
  },
  {
    id: 'm3',
    title: 'Banker Algorithm & Deadlock Avoidance Problem Set',
    unit: 'Unit 2 · CPU Scheduling & Deadlocks',
    category: 'Assignments',
    format: 'PDF',
    authorRole: 'Peer Solution',
  },
  {
    id: 'm4',
    title: 'POSIX Threads & Semaphore Synchronization Manual',
    unit: 'Unit 1 · Processes & Threads',
    category: 'Lab Manual',
    format: 'PDF',
    authorRole: 'Lab Guide',
  },
  {
    id: 'm5',
    title: 'Page Replacement Algorithms Solved Numericals',
    unit: 'Unit 3 · Paging & Virtual Memory',
    category: 'Notes',
    format: 'PDF',
    authorRole: 'Classmate Notes',
  },
]

export function CommunityPreviewSection() {
  const [selectedCategory, setSelectedCategory] = useState<PreviewCategory>('All')
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL')
  const [query, setQuery] = useState('')

  const normalizedQuery = query.trim().toLowerCase()
  const filteredMaterials = SAMPLE_MATERIALS.filter((item) => {
    const matchesCategory =
      selectedCategory === 'All' || item.category === selectedCategory
    const matchesUnit = selectedUnit === 'ALL' || item.unit === selectedUnit
    const matchesQuery =
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.unit.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    return matchesCategory && matchesUnit && matchesQuery
  })

  return (
    <section
      aria-labelledby="preview-heading"
      className="defer-section border-b border-border py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-3">
            <Badge variant="outline">Academic Community Preview</Badge>
            <h2
              id="preview-heading"
              className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Organized like Drive, collaborative like GitHub
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Interactive preview of how students explore subjects, filter unit resources,
              and fulfill peer requests across campus hierarchies.
            </p>
          </div>
          <Badge variant="accent">Interactive Product Preview</Badge>
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/70 px-4 py-3 sm:px-6">
            <nav aria-label="Sample hierarchy path" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Sample Campus</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span>B.Tech</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span>Computer Science</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span>Semester 4</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span className="font-medium text-brand-accent-text">
                CS402 · Operating Systems
              </span>
            </nav>

            <Button asChild variant="outline" size="sm">
              <Link to="/communities">View Communities</Link>
            </Button>
          </div>

          <CardContent className="grid gap-6 p-4 sm:p-6 lg:grid-cols-12">
            <aside aria-label="Sample unit selector" className="space-y-4 lg:col-span-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Units
                </p>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedUnit('ALL')}
                    className={cn(
                      'flex min-h-11 items-center justify-between rounded-xl border px-3 py-2 text-start text-sm touch-manipulation transition-colors cursor-pointer',
                      selectedUnit === 'ALL'
                        ? 'border-brand-accent-border bg-brand-accent-subtle font-medium text-brand-accent-text'
                        : 'border-border bg-background text-muted-foreground [@media(hover:hover)]:hover:text-foreground',
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      <FolderOpen className="size-4 shrink-0" aria-hidden="true" />
                      <span>All Units</span>
                    </span>
                  </button>
                  {SAMPLE_UNITS.map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setSelectedUnit(unit.label)}
                      className={cn(
                        'flex min-h-11 items-center justify-between rounded-xl border px-3 py-2 text-start text-sm touch-manipulation transition-colors cursor-pointer',
                        selectedUnit === unit.label
                          ? 'border-brand-accent-border bg-brand-accent-subtle font-medium text-brand-accent-text'
                          : 'border-border bg-background text-muted-foreground [@media(hover:hover)]:hover:text-foreground',
                      )}
                    >
                      <span className="truncate">{unit.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-background p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <GitPullRequest
                      className="size-3.5 text-brand-accent-text"
                      aria-hidden="true"
                    />
                    Sample Material Request
                  </span>
                  <Badge variant="outline">Open</Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  "Looking for updated Unit 3 virtual memory numericals from recent semester
                  lectures."
                </p>
                <Button asChild variant="secondary" size="sm" className="w-full">
                  <Link to="/upload">Fulfill Request</Link>
                </Button>
              </div>
            </aside>

            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <label htmlFor="preview-filter" className="visually-hidden">
                    Filter sample study materials
                  </label>
                  <Input
                    id="preview-filter"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Filter sample notes, units, or PYQs..."
                    className="ps-10"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
                {PREVIEW_CATEGORIES.map((category) => {
                  const active = selectedCategory === category
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        'inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium touch-manipulation transition-colors cursor-pointer sm:min-h-9 sm:px-3 sm:py-1',
                        active
                          ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                          : 'border-border bg-background text-muted-foreground [@media(hover:hover)]:hover:text-foreground active:bg-accent',
                      )}
                    >
                      {category}
                    </button>
                  )
                })}
              </div>

              <div className="space-y-2.5">
                {filteredMaterials.length > 0 ? (
                  filteredMaterials.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-medium text-foreground">{item.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.unit} · {item.authorRole}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="secondary">{item.category}</Badge>
                        <Badge variant="outline">{item.format}</Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center">
                    <p className="text-sm font-medium text-foreground">
                      No sample materials match this filter
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Clear the search query or switch back to All categories.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
