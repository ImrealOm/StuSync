import { Loader2, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, CardContent, Input, Select } from '@/components/ui'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'
import type { MaterialFileExtensionLabel } from '@/features/materials'
import { cn } from '@/lib/utils'

const FILE_TYPES: readonly ('ALL' | MaterialFileExtensionLabel)[] = [
  'ALL',
  'PDF',
  'DOCX',
  'PPTX',
  'PNG',
  'JPG',
]

export function DashboardExplorePage() {
  const { catalog, materials, loading, searchQuery, setSearchQuery } =
    useDashboard()
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL')
  const [selectedFileType, setSelectedFileType] = useState<
    'ALL' | MaterialFileExtensionLabel
  >('ALL')

  const rawCategory = searchParams.get('category') ?? 'ALL'
  const selectedCategory = useMemo(() => {
    if (rawCategory === 'ALL') return 'ALL'
    if (catalog.resourceCategories.length === 0) return rawCategory
    return catalog.resourceCategories.some((c) => c.slug === rawCategory)
      ? rawCategory
      : 'ALL'
  }, [catalog.resourceCategories, rawCategory])

  const handleCategoryChange = (slug: string) => {
    const next = new URLSearchParams(searchParams)
    if (slug === 'ALL') {
      next.delete('category')
    } else {
      next.set('category', slug)
    }
    setSearchParams(next, { replace: true })
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filtered = materials.filter((item) => {
    const matchesCategory =
      selectedCategory === 'ALL' || item.categorySlug === selectedCategory
    const matchesSubject =
      selectedSubject === 'ALL' || item.subjectId === selectedSubject
    const matchesFileType =
      selectedFileType === 'ALL' || item.fileExtensionLabel === selectedFileType
    const matchesSearch =
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.subjectName.toLowerCase().includes(normalizedQuery) ||
      item.subjectCode.toLowerCase().includes(normalizedQuery) ||
      item.uploaderName.toLowerCase().includes(normalizedQuery) ||
      (item.unitTitle?.toLowerCase().includes(normalizedQuery) ?? false)

    return matchesCategory && matchesSubject && matchesFileType && matchesSearch
  })

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Resource Catalog"
        title="Explore Resources"
        description="Filter real student-contributed study materials by category, subject, file type, or keyword."
        actions={
          <Button asChild variant="accent" className="w-full sm:w-auto">
            <Link to="/dashboard/upload">Upload Resource</Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          <search aria-label="Filter workspace resources" className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative min-w-0 md:col-span-6">
                <Search
                  className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="explore-filter-input" className="visually-hidden">
                  Filter resources
                </label>
                <Input
                  id="explore-filter-input"
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search title, subject code, unit, or contributor..."
                  className="ps-10"
                />
              </div>

              <div className="min-w-0 md:col-span-3">
                <label htmlFor="explore-subject-select" className="visually-hidden">
                  Filter by subject
                </label>
                <Select
                  id="explore-subject-select"
                  value={selectedSubject}
                  onChange={(event) => setSelectedSubject(event.target.value)}
                >
                  <option value="ALL">
                    All Subjects ({catalog.subjects.length})
                  </option>
                  {catalog.subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code} · {sub.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="min-w-0 md:col-span-3">
                <label htmlFor="explore-filetype-select" className="visually-hidden">
                  Filter by file type
                </label>
                <Select
                  id="explore-filetype-select"
                  value={selectedFileType}
                  onChange={(event) =>
                    setSelectedFileType(
                      event.target.value as 'ALL' | MaterialFileExtensionLabel,
                    )
                  }
                >
                  {FILE_TYPES.map((ft) => (
                    <option key={ft} value={ft}>
                      {ft === 'ALL' ? 'All File Types' : `${ft} Files`}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div
              role="group"
              aria-label="Filter by resource category"
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={selectedCategory === 'ALL'}
                  onClick={() => handleCategoryChange('ALL')}
                  className={cn(
                    'inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium touch-manipulation transition-colors cursor-pointer sm:min-h-9 sm:px-3 sm:py-1',
                    selectedCategory === 'ALL'
                      ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                      : 'border-border bg-background text-muted-foreground [@media(hover:hover)]:hover:text-foreground active:bg-accent',
                  )}
                >
                  All
                </button>
                {catalog.resourceCategories.map((cat) => {
                  const active = selectedCategory === cat.slug
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleCategoryChange(cat.slug)}
                      className={cn(
                        'inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium touch-manipulation transition-colors cursor-pointer sm:min-h-9 sm:px-3 sm:py-1',
                        active
                          ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                          : 'border-border bg-background text-muted-foreground [@media(hover:hover)]:hover:text-foreground active:bg-accent',
                      )}
                    >
                      {cat.name}
                    </button>
                  )
                })}
              </div>
              <Badge variant="outline" className="font-mono">
                {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
              </Badge>
            </div>
          </search>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2
              className="size-4 animate-spin text-brand-accent-text"
              aria-hidden="true"
            />
            <span>Loading study materials from Supabase...</span>
          </CardContent>
        </Card>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((resource, index) => (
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
            <p className="text-sm font-semibold text-foreground">
              {materials.length === 0
                ? 'No study materials uploaded yet'
                : 'No resources match those filters'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {materials.length > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedSubject('ALL')
                    setSelectedFileType('ALL')
                    handleCategoryChange('ALL')
                  }}
                >
                  Reset Filters
                </Button>
              ) : null}
              <Button asChild variant="accent" size="sm">
                <Link to="/dashboard/upload">Upload Study Material</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
