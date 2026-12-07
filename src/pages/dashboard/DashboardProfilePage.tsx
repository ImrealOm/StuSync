import {
  GraduationCap,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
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
  Select,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { AcademicProfileForm } from '@/features/profile'
import { formatSupabaseError } from '@/lib/supabase'
import type { AcademicEntityTypeDb } from '@/types/database'

export function DashboardProfilePage() {
  const { user } = useAuth()
  const {
    profile,
    materials,
    bookmarkedIds,
    entityRequests,
    proposeAcademicEntity,
    reviewEntityProposal,
  } = useDashboard()

  const [proposalType, setProposalType] =
    useState<AcademicEntityTypeDb>('subject')
  const [proposalName, setProposalName] = useState('')
  const [proposalCode, setProposalCode] = useState('')
  const [proposalReason, setProposalReason] = useState('')
  const [proposing, setProposing] = useState(false)
  const [proposalMessage, setProposalMessage] = useState<string | null>(null)
  const [proposalError, setProposalError] = useState<string | null>(null)
  const [reviewingId, setReviewingId] = useState<string | null>(null)

  const isModeratorOrAdmin =
    profile?.role === 'moderator' || profile?.role === 'admin'

  const myUploads = materials.filter((item) => item.uploaderId === user?.id)
  const totalUpvotesReceived = myUploads.reduce(
    (sum, item) => sum + item.upvoteCount,
    0,
  )
  const totalDownloadsReceived = myUploads.reduce(
    (sum, item) => sum + item.downloadCount,
    0,
  )

  const handleProposalSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProposalError(null)
    setProposalMessage(null)

    if (proposalName.trim().length < 2) {
      setProposalError('Please enter a name or title (at least 2 characters).')
      return
    }

    let parentId: string | null = null
    if (proposalType === 'course') parentId = profile?.collegeId ?? null
    if (proposalType === 'branch') parentId = profile?.courseId ?? null
    if (proposalType === 'semester') parentId = profile?.branchId ?? null

    const cleanedCode = proposalCode.trim()
    setProposing(true)
    try {
      await proposeAcademicEntity({
        entityType: proposalType,
        parentId,
        proposedData: {
          name: proposalName.trim(),
          title: proposalName.trim(),
          label: proposalName.trim(),
          slug: proposalName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-'),
          ...(cleanedCode
            ? { short_code: cleanedCode, code: cleanedCode }
            : {}),
        },
        reason: proposalReason.trim() || undefined,
      })
      setProposalName('')
      setProposalCode('')
      setProposalReason('')
      setProposalMessage(
        'Proposal queued in academic_entity_requests for moderator review.',
      )
    } catch (err) {
      setProposalError(formatSupabaseError(err, 'Failed to submit proposal.'))
    } finally {
      setProposing(false)
    }
  }

  const handleReviewProposal = async (
    requestId: string,
    decision: 'approved' | 'rejected',
  ) => {
    setReviewingId(requestId)
    try {
      await reviewEntityProposal({ requestId, decision })
    } finally {
      setReviewingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Account & Academic Context"
        title="Student Profile"
        description="Update your college, course, branch, and semester stored in public.profiles."
        actions={
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link to="/dashboard/settings">Open Settings</Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle as="h2">
                  {profile?.fullName || user?.email || 'Student'}
                </CardTitle>
                <CardDescription>{user?.email}</CardDescription>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant="outline" className="capitalize">
                  {profile?.role ?? 'student'}
                </Badge>
                <Badge variant="accent">Supabase Profile</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <AcademicProfileForm submitLabel="Save Profile" />
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <GraduationCap
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Contributor Summary</CardTitle>
              </div>
              <CardDescription>
                Live totals from your Supabase contributions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
                <span className="text-muted-foreground">
                  My Uploaded Materials
                </span>
                <Link
                  to="/dashboard/uploads"
                  className="inline-flex min-h-11 items-center font-mono font-semibold text-brand-accent-text [@media(hover:hover)]:hover:underline sm:min-h-0"
                >
                  {myUploads.length}
                </Link>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
                <span className="text-muted-foreground">
                  Total Helpful Upvotes
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {totalUpvotesReceived}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
                <span className="text-muted-foreground">
                  Total Peer Downloads
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {totalDownloadsReceived}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
                <span className="text-muted-foreground">Saved Bookmarks</span>
                <Link
                  to="/dashboard/bookmarks"
                  className="inline-flex min-h-11 items-center font-mono font-semibold text-brand-accent-text [@media(hover:hover)]:hover:underline sm:min-h-0"
                >
                  {bookmarkedIds.length}
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <PlusCircle
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Request New Academic Entry</CardTitle>
              </div>
              <CardDescription>
                Propose a missing college, course, branch, or subject.
                Authorized moderators review requests before adding them to the
                hierarchy.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {proposalError ? (
                <p role="alert" className="text-xs text-destructive">
                  {proposalError}
                </p>
              ) : null}
              {proposalMessage ? (
                <p role="status" className="text-xs text-brand-accent-text">
                  {proposalMessage}
                </p>
              ) : null}

              <form onSubmit={handleProposalSubmit} className="space-y-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label
                    htmlFor="proposal-entity-type"
                    className="text-sm font-medium text-foreground"
                  >
                    Entity type
                  </label>
                  <Select
                    id="proposal-entity-type"
                    value={proposalType}
                    onChange={(e) =>
                      setProposalType(e.target.value as AcademicEntityTypeDb)
                    }
                  >
                    <option value="subject">Subject</option>
                    <option value="branch">Branch</option>
                    <option value="course">Course</option>
                    <option value="college">College</option>
                    <option value="semester">Semester</option>
                  </Select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InputField
                    label="Name / Title"
                    name="proposal_name"
                    value={proposalName}
                    onChange={(e) => setProposalName(e.target.value)}
                    placeholder="e.g., Robotics & Automation"
                    required
                  />
                  <InputField
                    label="Code (optional)"
                    name="proposal_code"
                    value={proposalCode}
                    onChange={(e) => setProposalCode(e.target.value)}
                    placeholder="e.g., ROBO101"
                  />
                </div>

                <InputField
                  label="Reason / syllabus note (optional)"
                  name="proposal_reason"
                  value={proposalReason}
                  onChange={(e) => setProposalReason(e.target.value)}
                  placeholder="Optional reference link or department info"
                />

                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={proposing}
                  className="w-full sm:w-auto"
                >
                  {proposing ? 'Submitting...' : 'Submit Academic Proposal'}
                </Button>
              </form>

              {entityRequests.length > 0 ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {isModeratorOrAdmin
                        ? 'Moderation Queue'
                        : 'Your Submitted Proposals'}
                    </p>
                    {isModeratorOrAdmin ? (
                      <Badge variant="accent" className="gap-1 text-[10px]">
                        <ShieldCheck className="size-3" aria-hidden="true" />
                        Moderator
                      </Badge>
                    ) : null}
                  </div>
                  {entityRequests.slice(0, 5).map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-foreground capitalize">
                          {req.entityType.replace('_', ' ')}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {typeof req.proposedData === 'object' &&
                          req.proposedData !== null &&
                          !Array.isArray(req.proposedData)
                            ? String(
                                req.proposedData.name ??
                                  req.proposedData.title ??
                                  req.id,
                              )
                            : req.id}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            req.status === 'approved' ? 'accent' : 'outline'
                          }
                        >
                          {req.status}
                        </Badge>
                        {isModeratorOrAdmin && req.status === 'pending' ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={reviewingId === req.id}
                              onClick={() =>
                                void handleReviewProposal(req.id, 'approved')
                              }
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={reviewingId === req.id}
                              onClick={() =>
                                void handleReviewProposal(req.id, 'rejected')
                              }
                            >
                              Reject
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
