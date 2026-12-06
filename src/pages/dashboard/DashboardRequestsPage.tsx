import {
  AlertTriangle,
  CheckCircle2,
  GitPullRequest,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { formatSupabaseError } from '@/lib/supabase'

export function DashboardRequestsPage() {
  const { user } = useAuth()
  const {
    catalog,
    requests,
    loading,
    submitRequest,
    removeRequest,
    acceptResponse,
  } = useDashboard()

  const [title, setTitle] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [selectedUnitId, setSelectedUnitId] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [selectedCommunityId, setSelectedCommunityId] = useState('')
  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const activeSubjectId = useMemo(() => {
    if (
      selectedSubjectId &&
      catalog.subjects.some((s) => s.id === selectedSubjectId)
    ) {
      return selectedSubjectId
    }
    return catalog.subjects[0]?.id ?? ''
  }, [catalog.subjects, selectedSubjectId])

  const activeCategoryId = useMemo(() => {
    if (
      selectedCategoryId &&
      catalog.resourceCategories.some((c) => c.id === selectedCategoryId)
    ) {
      return selectedCategoryId
    }
    return catalog.resourceCategories[0]?.id ?? ''
  }, [catalog.resourceCategories, selectedCategoryId])

  const availableUnits = useMemo(
    () => catalog.units.filter((u) => u.subjectId === activeSubjectId),
    [activeSubjectId, catalog.units],
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    if (!activeSubjectId) {
      setFormError('Please select a subject.')
      return
    }
    if (!activeCategoryId) {
      setFormError('Please select a resource category.')
      return
    }
    if (title.trim().length < 3) {
      setFormError(
        'Please enter a descriptive request title (at least 3 characters).',
      )
      return
    }

    setSubmitting(true)
    try {
      await submitRequest({
        subjectId: activeSubjectId,
        unitId: selectedUnitId || null,
        communityId: selectedCommunityId || null,
        categoryId: activeCategoryId,
        title,
        details,
      })
      setTitle('')
      setDetails('')
      setSelectedUnitId('')
    } catch (err) {
      setFormError(formatSupabaseError(err, 'Failed to post material request.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleAcceptResponse = async (responseId: string) => {
    setAcceptingId(responseId)
    try {
      await acceptResponse(responseId)
    } catch (err) {
      setFormError(formatSupabaseError(err, 'Failed to accept response.'))
    } finally {
      setAcceptingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Peer Requests"
        title="Material Requests"
        description="Ask classmates and seniors across semesters for missing notes, PYQs, formula sheets, or viva guides."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle as="h2">Post Request</CardTitle>
              <Badge variant="accent">Saved to Postgres</Badge>
            </div>
            <CardDescription>
              Requests appear immediately for students across your campus.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-foreground"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <span>{formError}</span>
                </div>
              ) : null}

              <InputField
                label="What material do you need?"
                name="request_title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g., Unit 3 Vector Calculus solved notes"
                minLength={3}
                required
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="req-subject"
                    className="text-sm font-medium text-foreground"
                  >
                    Subject
                  </label>
                  <select
                    id="req-subject"
                    value={activeSubjectId}
                    onChange={(event) => {
                      setSelectedSubjectId(event.target.value)
                      setSelectedUnitId('')
                    }}
                    className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {catalog.subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code} · {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="req-category"
                    className="text-sm font-medium text-foreground"
                  >
                    Category
                  </label>
                  <select
                    id="req-category"
                    value={activeCategoryId}
                    onChange={(event) =>
                      setSelectedCategoryId(event.target.value)
                    }
                    className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {catalog.resourceCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="req-unit"
                    className="text-sm font-medium text-foreground"
                  >
                    Specific unit (optional)
                  </label>
                  <select
                    id="req-unit"
                    value={selectedUnitId}
                    onChange={(event) => setSelectedUnitId(event.target.value)}
                    className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">Any unit / full subject</option>
                    {availableUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {u.unitNumber} · {u.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="req-community"
                    className="text-sm font-medium text-foreground"
                  >
                    Target community (optional)
                  </label>
                  <select
                    id="req-community"
                    value={selectedCommunityId}
                    onChange={(event) =>
                      setSelectedCommunityId(event.target.value)
                    }
                    className="min-h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">All campus</option>
                    {catalog.communities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <InputField
                label="Extra context (optional)"
                name="request_details"
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Exam type, year, or topic focus"
              />

              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={submitting || !activeSubjectId || !activeCategoryId}
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Posting Request...</span>
                  </>
                ) : (
                  <>
                    <Plus className="size-4" aria-hidden="true" />
                    <span>Post Material Request</span>
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-7">
          {loading ? (
            <Card>
              <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
                <Loader2
                  className="size-4 animate-spin text-brand-accent-text"
                  aria-hidden="true"
                />
                <span>Loading requests...</span>
              </CardContent>
            </Card>
          ) : requests.length > 0 ? (
            requests.map((req) => {
              const isOwner = req.requesterId === user?.id
              return (
                <Card key={req.id}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="accent" className="font-mono">
                            {req.subjectCode}
                          </Badge>
                          <Badge variant="secondary">{req.categoryLabel}</Badge>
                          <Badge
                            variant={
                              req.status === 'fulfilled' ? 'accent' : 'outline'
                            }
                          >
                            {req.status}
                          </Badge>
                          {req.communityName ? (
                            <Badge variant="outline">{req.communityName}</Badge>
                          ) : null}
                        </div>
                        <h2 className="font-heading text-base font-semibold text-foreground">
                          {req.title}
                        </h2>
                        {req.details ? (
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {req.details}
                          </p>
                        ) : null}
                        <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <GitPullRequest
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          {req.requesterName} · {req.postedDateLabel}
                          {req.unitNumber !== null
                            ? ` · Unit ${req.unitNumber}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {req.status === 'open' ? (
                          <Button asChild variant="outline" size="sm">
                            <Link to={`/dashboard/upload?requestId=${req.id}`}>
                              Fulfill
                            </Link>
                          </Button>
                        ) : null}
                        {isOwner ? (
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Delete request ${req.title}`}
                            onClick={() => void removeRequest(req.id)}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {req.responses.length > 0 ? (
                      <div className="space-y-2 border-t border-border pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Peer Responses ({req.responses.length})
                        </p>
                        {req.responses.map((resp) => (
                          <div
                            key={resp.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs"
                          >
                            <div className="space-y-0.5">
                              <p className="font-medium text-foreground">
                                {resp.responderName}
                                {resp.resourceTitle
                                  ? ` · ${resp.resourceTitle}`
                                  : ''}
                              </p>
                              {resp.message ? (
                                <p className="text-muted-foreground">
                                  {resp.message}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  resp.status === 'accepted'
                                    ? 'accent'
                                    : 'outline'
                                }
                              >
                                {resp.status}
                              </Badge>
                              {isOwner &&
                              req.status === 'open' &&
                              resp.status === 'submitted' ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={acceptingId === resp.id}
                                  onClick={() => void handleAcceptResponse(resp.id)}
                                >
                                  <CheckCircle2
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {acceptingId === resp.id
                                      ? 'Accepting...'
                                      : 'Accept'}
                                  </span>
                                </Button>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              )
            })
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                No material requests posted yet. Use the form to create the
                first request.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
