import { Loader2, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, CardContent, Input } from '@/components/ui'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'
import {
  MATERIAL_CATEGORY_OPTIONS,
  type MaterialFileExtensionLabel,
} from '@/features/materials'
import type { MaterialCategoryDb } from '@/types/database'
import { cn } from '@/lib/utils'

const FILE_TYPES: readonly ('ALL' | MaterialFileExtensionLabel)[] = [
  'ALL',
  'PDF',
  'DOCX',
  'PPTX',
  'PNG',
  'JPG',
]

function parseCategoryParam(value: string | null): 'ALL' | MaterialCategoryDb {
  if (
    value === 'notes' ||
    value === 'pyq' ||
    value === 'assignment' ||
    value === 'lab_manual' ||
    value === 'reference'
  ) {
    return value
  }
  return 'ALL'
}

export function DashboardExplorePage() {
  const { catalog, materials, loading, searchQuery, setSearchQuery } = useDashboard()
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL')
  const [selectedFileType, setSelectedFileType] = useState<
    'ALL' | MaterialFileExtensionLabel
  >('ALL')

  const selectedCategory = parseCategoryParam(searchParams.get('category'))

  const handleCategoryChange = (category: 'ALL' | MaterialCategoryDb) => {
    const next = new URLSearchParams(searchParams)
    if (category === 'ALL') {
      next.delete('category')
    } else {
      next.set('category', category)
    }
    setSearchParams(next, { replace: true })
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filtered = materials.filter((item) => {
    const matchesCategory =
      selectedCategory === 'ALL' || item.category === selectedCategory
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
          <Button asChild variant="accent">
            <Link to="/dashboard/upload">Upload Resource</Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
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
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search title, subject code, unit, or contributor..."
                className="ps-10"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="explore-subject-select" className="visually-hidden">
                Filter by subject
              </label>
              <select
                id="explore-subject-select"
                value={selectedSubject}
                onChange={(event) => setSelectedSubject(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="ALL">All Subjects ({catalog.subjects.length})</option>
                {catalog.subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} · {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="explore-filetype-select" className="visually-hidden">
                Filter by file type
              </label>
              <select
                id="explore-filetype-select"
                value={selectedFileType}
                onChange={(event) =>
                  setSelectedFileType(
                    event.target.value as 'ALL' | MaterialFileExtensionLabel,
                  )
                }
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                {FILE_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {ft === 'ALL' ? 'All File Types' : `${ft} Files`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter by resource category"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={selectedCategory === 'ALL'}
                onClick={() => handleCategoryChange('ALL')}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                  selectedCategory === 'ALL'
                    ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                All
              </button>
              {MATERIAL_CATEGORY_OPTIONS.map((opt) => {
                const active = selectedCategory === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleCategoryChange(opt.value)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
            <Badge variant="outline" className="font-mono">
              {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
            <span>Loading study materials from Supabase...</span>
          </CardContent>
        </Card>
      ) : filtered.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} />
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
