import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Download,
  Eye,
  FileText,
  FolderTree,
  Loader2,
  RefreshCw,
  Search,
  Share2,
  ThumbsUp,
  UploadCloud,
  User,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
  Input,
  Select,
} from '@/components/ui'
import { useAcademicHierarchy } from '@/features/hierarchy'
import {
  fetchStudyMaterials,
  incrementMaterialDownload,
  type StudyMaterialItem,
} from '@/features/materials'
import { isTrustedSupabaseStorageUrl } from '@/lib/security'
import { shareStudyResource } from '@/lib/share'
import { formatSupabaseError } from '@/lib/supabase'
import { cn } from '@/lib/utils'

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    catalog,
    loading: hierarchyLoading,
    error: hierarchyError,
    reload: reloadHierarchy,
  } = useAcademicHierarchy()

  const [materials, setMaterials] = useState<StudyMaterialItem[]>([])
  const [materialsLoading, setMaterialsLoading] = useState(true)
  const [materialsError, setMaterialsError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterialItem | null>(
    null,
  )
  const [sharedCopiedId, setSharedCopiedId] = useState<string | null>(null)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const dialogTitleId = useId()

  const collegeId = searchParams.get('college') ?? ''
  const courseId = searchParams.get('course') ?? ''
  const branchId = searchParams.get('branch') ?? ''
  const semesterId = searchParams.get('sem') ?? ''
  const subjectId = searchParams.get('subject') ?? ''
  const unitId = searchParams.get('unit') ?? ''
  const rawCategory = searchParams.get('category') ?? 'ALL'

  const categoryFilter = useMemo(() => {
    if (rawCategory === 'ALL') return 'ALL'
    if (catalog.resourceCategories.length === 0) return rawCategory
    return catalog.resourceCategories.some((c) => c.slug === rawCategory)
      ? rawCategory
      : 'ALL'
  }, [catalog.resourceCategories, rawCategory])

  const loadMaterials = useCallback(async () => {
    setMaterialsLoading(true)
    setMaterialsError(null)
    try {
      const rows = await fetchStudyMaterials()
      setMaterials(rows)
    } catch (err) {
      setMaterialsError(
        formatSupabaseError(err, 'Unable to load study resources.'),
      )
    } finally {
      setMaterialsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    fetchStudyMaterials()
      .then((rows) => {
        if (cancelled) return
        setMaterials(rows)
        setMaterialsError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setMaterialsError(
          formatSupabaseError(err, 'Unable to load study resources.'),
        )
      })
      .finally(() => {
        if (!cancelled) {
          setMaterialsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (previewMaterial && !dialog.open) {
      dialog.showModal()
    } else if (!previewMaterial && dialog.open) {
      dialog.close()
    }
  }, [previewMaterial])

  const updateHierarchyParam = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, val] of Object.entries(updates)) {
      if (!val || val === 'ALL') {
        next.delete(key)
      } else {
        next.set(key, val)
      }
    }
    setSearchParams(next, { replace: true })
  }

  const availableCourses = useMemo(
    () =>
      collegeId
        ? catalog.courses.filter((c) => c.collegeId === collegeId)
        : catalog.courses,
    [catalog.courses, collegeId],
  )

  const availableBranches = useMemo(
    () =>
      courseId
        ? catalog.branches.filter((b) => b.courseId === courseId)
        : availableCourses.length > 0
          ? catalog.branches.filter((b) =>
              availableCourses.some((c) => c.id === b.courseId),
            )
          : catalog.branches,
    [availableCourses, catalog.branches, courseId],
  )

  const availableSemesters = useMemo(
    () =>
      branchId
        ? catalog.semesters.filter((s) => s.branchId === branchId)
        : catalog.semesters.filter((s) =>
            availableBranches.some((b) => b.id === s.branchId),
          ),
    [availableBranches, branchId, catalog.semesters],
  )

  const availableCurriculumSubjects = useMemo(
    () =>
      semesterId
        ? catalog.curriculumSubjects.filter((cs) => cs.semesterId === semesterId)
        : catalog.curriculumSubjects.filter((cs) =>
            availableSemesters.some((sem) => sem.id === cs.semesterId),
          ),
    [availableSemesters, catalog.curriculumSubjects, semesterId],
  )

  const availableSubjects = useMemo(() => {
    const subjectIds = new Set(
      availableCurriculumSubjects.map((cs) => cs.subjectId),
    )
    return catalog.subjects.filter(
      (sub) => subjectIds.size === 0 || subjectIds.has(sub.id),
    )
  }, [availableCurriculumSubjects, catalog.subjects])

  const availableUnits = useMemo(
    () =>
      subjectId
        ? catalog.units.filter((u) => u.subjectId === subjectId)
        : catalog.units.filter((u) =>
            availableSubjects.some((sub) => sub.id === u.subjectId),
          ),
    [availableSubjects, catalog.units, subjectId],
  )

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return materials.filter((item) => {
      if (collegeId && item.collegeId !== collegeId) return false
      if (courseId && item.courseId !== courseId) return false
      if (branchId && item.branchId !== branchId) return false
      if (semesterId && item.semesterId !== semesterId) return false
      if (subjectId && item.subjectId !== subjectId) return false
      if (unitId && item.unitId !== unitId) return false
      if (categoryFilter !== 'ALL' && item.categorySlug !== categoryFilter) {
        return false
      }
      if (!q) return true

      return (
        item.title.toLowerCase().includes(q) ||
        item.subjectCode.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        (item.unitTitle?.toLowerCase().includes(q) ?? false) ||
        item.uploaderName.toLowerCase().includes(q)
      )
    })
  }, [
    branchId,
    categoryFilter,
    collegeId,
    courseId,
    materials,
    searchQuery,
    semesterId,
    subjectId,
    unitId,
  ])

  const hasDemoHierarchy = catalog.colleges.some((c) => c.isDemo)

  const handleDownload = async (item: StudyMaterialItem) => {
    if (isTrustedSupabaseStorageUrl(item.publicUrl)) {
      window.open(item.publicUrl, '_blank', 'noopener,noreferrer')
    }
    try {
      await incrementMaterialDownload(item.id)
      setMaterials((prev) =>
        prev.map((m) =>
          m.id === item.id ? { ...m, downloadCount: m.downloadCount + 1 } : m,
        ),
      )
    } catch {
      // File already opened; non-fatal if telemetry RPC fails.
    }
  }

  const handleShare = async (item: StudyMaterialItem) => {
    const params = new URLSearchParams()
    if (item.subjectId) params.set('subject', item.subjectId)
    if (item.categorySlug) params.set('category', item.categorySlug)
    const outcome = await shareStudyResource({
      title: item.title,
      subjectCode: item.subjectCode,
      subjectName: item.subjectName,
      url: `${window.location.origin}/explore?${params.toString()}`,
    })
    if (outcome === 'copied') {
      setSharedCopiedId(item.id)
      window.setTimeout(() => {
        setSharedCopiedId((prev) => (prev === item.id ? null : prev))
      }, 1800)
    }
  }

  const combinedError = hierarchyError || materialsError
  const isLoading = hierarchyLoading || materialsLoading

  return (
    <PageContainer
      eyebrow="Live Academic Catalog"
      title="Explore Academic Resources"
      description="Filter real student-shared notes, PYQs, assignments, and practical manuals across the PostgreSQL academic hierarchy."
      actions={
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="accent">
            <Link to="/upload">
              <UploadCloud className="size-4" aria-hidden="true" />
              <span>Share Material</span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/communities">Communities</Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {combinedError ? (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5 text-xs">
              <div className="flex items-start gap-2.5 text-destructive">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Unable to load live Supabase data</p>
                  <p className="mt-0.5 text-muted-foreground">{combinedError}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void reloadHierarchy()
                  void loadMaterials()
                }}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <FolderTree className="size-4 text-brand-accent-text" aria-hidden="true" />
                <CardTitle as="h2">Normalized Academic Hierarchy Filter</CardTitle>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {hasDemoHierarchy ? (
                  <Badge variant="secondary">Demo Curriculum · Editable</Badge>
                ) : null}
                <Badge variant="outline" className="font-mono">
                  {catalog.colleges.length}{' '}
                  {catalog.colleges.length === 1 ? 'college' : 'colleges'} ·{' '}
                  {catalog.subjects.length} subjects · {catalog.units.length} units
                </Badge>
              </div>
            </div>
            <CardDescription>
              Select College → Course → Branch → Semester → Subject → Unit to narrow
              study resources. Seeded JSPM University curriculum is editable demonstration data.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <search aria-label="Filter academic resources" className="space-y-4">
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3">
                <Select
                  aria-label="Filter by college"
                  value={collegeId}
                  onChange={(e) =>
                    updateHierarchyParam({
                      college: e.target.value,
                      course: '',
                      branch: '',
                      sem: '',
                      subject: '',
                      unit: '',
                    })
                  }
                >
                  <option value="">All Colleges ({catalog.colleges.length})</option>
                  {catalog.colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortCode})
                      {c.isDemo ? ' [Demo]' : ''}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="Filter by course"
                  value={courseId}
                  onChange={(e) =>
                    updateHierarchyParam({
                      course: e.target.value,
                      branch: '',
                      sem: '',
                      subject: '',
                      unit: '',
                    })
                  }
                >
                  <option value="">All Courses ({availableCourses.length})</option>
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortCode} · {c.name}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="Filter by branch"
                  value={branchId}
                  onChange={(e) =>
                    updateHierarchyParam({
                      branch: e.target.value,
                      sem: '',
                      subject: '',
                      unit: '',
                    })
                  }
                >
                  <option value="">All Branches ({availableBranches.length})</option>
                  {availableBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortCode} · {b.name}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="Filter by semester"
                  value={semesterId}
                  onChange={(e) =>
                    updateHierarchyParam({
                      sem: e.target.value,
                      subject: '',
                      unit: '',
                    })
                  }
                >
                  <option value="">All Semesters ({availableSemesters.length})</option>
                  {availableSemesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="Filter by subject"
                  value={subjectId}
                  onChange={(e) =>
                    updateHierarchyParam({
                      subject: e.target.value,
                      unit: '',
                    })
                  }
                >
                  <option value="">All Subjects ({availableSubjects.length})</option>
                  {availableSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code} · {sub.name}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="Filter by unit"
                  value={unitId}
                  onChange={(e) => updateHierarchyParam({ unit: e.target.value })}
                >
                  <option value="">All Units ({availableUnits.length})</option>
                  {availableUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {u.unitNumber} · {u.title}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative min-w-0 flex-1 sm:max-w-md">
                  <Search
                    className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <label htmlFor="public-explore-search" className="visually-hidden">
                    Search study materials
                  </label>
                  <Input
                    id="public-explore-search"
                    type="search"
                    inputMode="search"
                    enterKeyHint="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, subject code, unit, or contributor..."
                    className="ps-10"
                  />
                </div>

                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Filter by category"
                >
                  <button
                    type="button"
                    aria-pressed={categoryFilter === 'ALL'}
                    onClick={() => updateHierarchyParam({ category: 'ALL' })}
                    className={cn(
                      'inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium touch-manipulation transition-colors cursor-pointer sm:min-h-9 sm:px-3 sm:py-1',
                      categoryFilter === 'ALL'
                        ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                        : 'border-border bg-background text-muted-foreground [@media(hover:hover)]:hover:text-foreground active:bg-accent',
                    )}
                  >
                    All
                  </button>
                  {catalog.resourceCategories.map((cat) => {
                    const active = categoryFilter === cat.slug
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateHierarchyParam({ category: cat.slug })}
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
              </div>
            </search>
          </CardContent>
        </Card>

        {isLoading ? (
          <Card>
            <CardContent className="flex items-center justify-center gap-2.5 p-10 text-sm text-muted-foreground">
              <Loader2
                className="size-4 animate-spin text-brand-accent-text"
                aria-hidden="true"
              />
              <span>Loading academic catalog from Supabase...</span>
            </CardContent>
          </Card>
        ) : filteredMaterials.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredMaterials.map((item, index) => (
              <Card
                key={item.id}
                interactive
                className={cn(
                  'flex flex-col justify-between',
                  index >= 3 && 'defer-card',
                )}
              >
                <CardHeader className="gap-2.5 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="accent" className="font-mono text-[11px]">
                        <FileText className="size-3" aria-hidden="true" />
                        {item.fileExtensionLabel} · {item.fileSizeLabel}
                      </Badge>
                      <Badge variant="secondary">{item.categoryLabel}</Badge>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <ThumbsUp className="size-3.5" aria-hidden="true" />
                        {item.upvoteCount}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={
                          sharedCopiedId === item.id
                            ? `Copied link for ${item.title}`
                            : `Share ${item.title}`
                        }
                        onClick={() => void handleShare(item)}
                        className={cn(
                          'size-11 rounded-xl border sm:size-9',
                          sharedCopiedId === item.id
                            ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                            : 'border-transparent text-muted-foreground [@media(hover:hover)]:hover:border-border [@media(hover:hover)]:hover:text-foreground',
                        )}
                      >
                        {sharedCopiedId === item.id ? (
                          <Check className="size-4" aria-hidden="true" />
                        ) : (
                          <Share2 className="size-4" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <CardTitle as="h3" className="text-base leading-snug">
                      {item.title}
                    </CardTitle>
                    <p className="text-xs font-medium text-muted-foreground">
                      <span className="font-mono text-foreground/85">
                        {item.subjectCode}
                      </span>
                      {' · '}
                      {item.subjectName}
                      {item.unitNumber !== null ? ` · Unit ${item.unitNumber}` : ''}
                    </p>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pb-4">
                  {item.description ? (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="size-3.5" aria-hidden="true" />
                      {item.uploaderName}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-3.5" aria-hidden="true" />
                      {item.uploadDateLabel}
                    </span>
                    <span className="font-mono">{item.downloadCount} downloads</span>
                  </div>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3.5 sm:flex-nowrap sm:px-5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setPreviewMaterial(item)}
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1"
                    onClick={() => void handleDownload(item)}
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    <span>Download</span>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="space-y-4 p-10 text-center">
              <p className="text-base font-semibold text-foreground">
                {materials.length === 0
                  ? 'No study resources uploaded yet'
                  : 'No resources match your current filters'}
              </p>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
                {materials.length === 0
                  ? `Connected to Supabase (${catalog.subjects.length} seeded subjects and ${catalog.units.length} units ready). Sign in to upload the first notes, PYQ, or practical manual!`
                  : 'Try clearing the search query or selecting a broader subject/category filter.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {materials.length > 0 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('')
                      setSearchParams(new URLSearchParams(), { replace: true })
                    }}
                  >
                    Reset Filters
                  </Button>
                ) : null}
                <Button asChild variant="accent" size="sm">
                  <Link to="/upload">
                    <span>Upload First Resource</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <dialog
          ref={dialogRef}
          aria-labelledby={dialogTitleId}
          onCancel={(e) => {
            e.preventDefault()
            setPreviewMaterial(null)
          }}
          onClick={(e) => {
            if (e.target === dialogRef.current) setPreviewMaterial(null)
          }}
          className="stusync-dialog m-auto w-[calc(100dvw-1rem)] max-h-[92dvh] overflow-auto rounded-xl border border-border bg-card p-0 text-card-foreground shadow-2xl sm:w-[min(94dvw,48rem)] sm:max-h-[90dvh]"
        >
          {previewMaterial ? (
            <div className="flex flex-col">
              <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:gap-4 sm:px-6">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent" className="font-mono">
                      {previewMaterial.fileExtensionLabel} ·{' '}
                      {previewMaterial.fileSizeLabel}
                    </Badge>
                    <Badge variant="secondary">{previewMaterial.categoryLabel}</Badge>
                  </div>
                  <h1
                    id={dialogTitleId}
                    className="font-heading text-lg font-bold text-foreground sm:text-xl"
                  >
                    {previewMaterial.title}
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    {previewMaterial.subjectCode} · {previewMaterial.subjectName}
                    {previewMaterial.unitNumber !== null
                      ? ` · Unit ${previewMaterial.unitNumber}: ${previewMaterial.unitTitle}`
                      : ''}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setPreviewMaterial(null)}
                  aria-label="Close preview"
                  className="shrink-0"
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                {previewMaterial.mimeType === 'application/pdf' &&
                isTrustedSupabaseStorageUrl(previewMaterial.publicUrl) ? (
                  <iframe
                    src={previewMaterial.publicUrl}
                    title={previewMaterial.title}
                    referrerPolicy="no-referrer"
                    className="h-[46dvh] w-full rounded-xl border border-border bg-background sm:h-[55dvh]"
                  />
                ) : previewMaterial.mimeType.startsWith('image/') &&
                  isTrustedSupabaseStorageUrl(previewMaterial.publicUrl) ? (
                  <img
                    src={previewMaterial.publicUrl}
                    alt={previewMaterial.title}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="max-h-[46dvh] w-full rounded-xl border border-border bg-background object-contain sm:max-h-[55dvh]"
                  />
                ) : (
                  <div className="rounded-xl border border-border bg-background p-5 text-center text-xs text-muted-foreground sm:p-6">
                    Inline preview is available for PDF and image files. Click Download to
                    open{' '}
                    <span className="font-mono text-foreground">
                      {previewMaterial.fileName}
                    </span>
                    .
                  </div>
                )}
                {previewMaterial.description ? (
                  <p className="text-sm text-muted-foreground">
                    {previewMaterial.description}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/60 px-4 py-3.5 sm:px-6 sm:py-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleShare(previewMaterial)}
                  className={cn(
                    sharedCopiedId === previewMaterial.id &&
                      'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text',
                  )}
                >
                  {sharedCopiedId === previewMaterial.id ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <Share2 className="size-4" aria-hidden="true" />
                  )}
                  <span>
                    {sharedCopiedId === previewMaterial.id ? 'Link Copied' : 'Share'}
                  </span>
                </Button>
                <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
                  <Button variant="ghost" onClick={() => setPreviewMaterial(null)}>
                    Close
                  </Button>
                  <Button
                    variant="accent"
                    onClick={() => void handleDownload(previewMaterial)}
                  >
                    <Download className="size-4" aria-hidden="true" />
                    <span>Download</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </dialog>
      </div>
    </PageContainer>
  )
}
