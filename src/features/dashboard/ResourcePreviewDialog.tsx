import {
  Bookmark,
  Calendar,
  Check,
  Download,
  FileText,
  Flag,
  Lock,
  Share2,
  ThumbsUp,
  User,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Badge, Button, Input } from '@/components/ui'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { isTrustedSupabaseStorageUrl } from '@/lib/security'
import { shareStudyResource } from '@/lib/share'
import { cn } from '@/lib/utils'

/**
 * Accessible modal preview using native HTML `<dialog>` (`showModal()`).
 * Renders real PDF/image previews from Supabase Storage.
 */
export function ResourcePreviewDialog() {
  const {
    previewMaterial,
    closePreview,
    bookmarkedIds,
    votedIds,
    toggleBookmark,
    toggleVote,
    downloadMaterial,
    submitReport,
  } = useDashboard()

  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [showReportForm, setShowReportForm] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reporting, setReporting] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (previewMaterial && !dialog.open) {
      dialog.showModal()
    } else if (!previewMaterial && dialog.open) {
      dialog.close()
    }
  }, [previewMaterial])

  const isBookmarked = previewMaterial ? bookmarkedIds.includes(previewMaterial.id) : false
  const isVoted = previewMaterial ? votedIds.includes(previewMaterial.id) : false

  const handleClose = () => {
    setShowReportForm(false)
    setReportReason('')
    setShareCopied(false)
    closePreview()
  }

  const handleShare = async () => {
    if (!previewMaterial) return
    const params = new URLSearchParams()
    if (previewMaterial.subjectId) params.set('subject', previewMaterial.subjectId)
    if (previewMaterial.categorySlug) params.set('category', previewMaterial.categorySlug)
    const outcome = await shareStudyResource({
      title: previewMaterial.title,
      subjectCode: previewMaterial.subjectCode,
      subjectName: previewMaterial.subjectName,
      url: `${window.location.origin}/explore?${params.toString()}`,
    })
    if (outcome === 'copied') {
      setShareCopied(true)
      window.setTimeout(() => setShareCopied(false), 1800)
    }
  }

  const handleSubmitReport = async () => {
    if (!previewMaterial || reportReason.trim().length < 4 || reporting) return
    setReporting(true)
    try {
      await submitReport(previewMaterial.id, reportReason)
      setShowReportForm(false)
      setReportReason('')
    } finally {
      setReporting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          handleClose()
        }
      }}
      className="stusync-dialog m-auto w-[calc(100dvw-1rem)] max-h-[92dvh] overflow-auto rounded-xl border border-border bg-card p-0 text-card-foreground shadow-2xl sm:w-[min(94dvw,48rem)] sm:max-h-[90dvh]"
    >
      {previewMaterial ? (
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent" className="font-mono">
                  <FileText className="size-3" aria-hidden="true" />
                  {previewMaterial.fileExtensionLabel} · {previewMaterial.fileSizeLabel}
                </Badge>
                <Badge variant="secondary">{previewMaterial.categoryLabel}</Badge>
                {previewMaterial.visibility === 'community' ? (
                  <Badge variant="outline" className="gap-1">
                    <Users className="size-3" aria-hidden="true" />
                    Community
                  </Badge>
                ) : previewMaterial.visibility === 'private' ? (
                  <Badge variant="outline" className="gap-1">
                    <Lock className="size-3" aria-hidden="true" />
                    Private
                  </Badge>
                ) : null}
                {previewMaterial.academicYear ? (
                  <Badge variant="outline">{previewMaterial.academicYear}</Badge>
                ) : null}
              </div>
              <h1
                id={titleId}
                className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl"
              >
                {previewMaterial.title}
              </h1>
              <p className="text-xs text-muted-foreground">
                <span className="font-mono text-foreground">
                  {previewMaterial.subjectCode}
                </span>
                {' · '}
                {previewMaterial.subjectName}
                {previewMaterial.courseShortCode || previewMaterial.branchShortCode
                  ? ` · ${[
                      previewMaterial.courseShortCode,
                      previewMaterial.branchShortCode,
                      previewMaterial.semesterNumber
                        ? `Sem ${previewMaterial.semesterNumber}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}`
                  : ''}
                {previewMaterial.unitNumber !== null
                  ? ` · Unit ${previewMaterial.unitNumber}: ${previewMaterial.unitTitle}`
                  : ''}
              </p>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={handleClose}
              aria-label="Close preview modal"
              className="shrink-0"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
            {previewMaterial.mimeType === 'application/pdf' &&
            isTrustedSupabaseStorageUrl(previewMaterial.publicUrl) ? (
              <iframe
                src={previewMaterial.publicUrl}
                title={previewMaterial.title}
                referrerPolicy="no-referrer"
                className="h-[46dvh] w-full rounded-xl border border-border bg-background sm:h-[52dvh]"
              />
            ) : previewMaterial.mimeType.startsWith('image/') &&
              isTrustedSupabaseStorageUrl(previewMaterial.publicUrl) ? (
              <img
                src={previewMaterial.publicUrl}
                alt={previewMaterial.title}
                decoding="async"
                referrerPolicy="no-referrer"
                className="max-h-[46dvh] w-full rounded-xl border border-border bg-background object-contain sm:max-h-[52dvh]"
              />
            ) : (
              <div className="rounded-xl border border-border bg-background p-5 text-xs text-muted-foreground">
                Inline browser preview is available for verified PDF and image
                resources. Download{' '}
                <span className="font-mono text-foreground">
                  {previewMaterial.fileName}
                </span>{' '}
                to open it locally.
              </div>
            )}

            {previewMaterial.description ? (
              <div className="space-y-1.5">
                <h2 className="font-heading text-sm font-semibold text-foreground">
                  Notes Summary
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {previewMaterial.description}
                </p>
              </div>
            ) : null}

            {previewMaterial.communities.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Shared in:
                </span>
                {previewMaterial.communities.map((community) => (
                  <Badge key={community.id} variant="outline">
                    {community.name}
                  </Badge>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <User className="size-3.5" aria-hidden="true" />
                Contributor: {previewMaterial.uploaderName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5" aria-hidden="true" />
                Uploaded: {previewMaterial.uploadDateLabel}
              </span>
              <span className="font-mono">
                {previewMaterial.downloadCount} downloads · {previewMaterial.upvoteCount}{' '}
                upvotes
              </span>
            </div>

            {showReportForm ? (
              <div className="space-y-2 rounded-xl border border-border bg-background p-4">
                <label
                  htmlFor="report-reason-input"
                  className="text-xs font-medium text-foreground"
                >
                  Report broken link, wrong unit, or spam
                </label>
                <div className="flex flex-wrap gap-2">
                  <Input
                    id="report-reason-input"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Briefly describe the issue..."
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reporting || reportReason.trim().length < 4}
                    onClick={() => void handleSubmitReport()}
                  >
                    Submit Report
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 border-t border-border bg-background/60 px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void toggleVote(previewMaterial)}
                aria-pressed={isVoted}
                className={cn(
                  isVoted &&
                    'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text',
                )}
              >
                <ThumbsUp className="size-4" aria-hidden="true" />
                <span>
                  {isVoted ? 'Upvoted' : 'Upvote'} ({previewMaterial.upvoteCount})
                </span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void toggleBookmark(previewMaterial)}
                aria-pressed={isBookmarked}
                className={cn(
                  isBookmarked &&
                    'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text',
                )}
              >
                <Bookmark
                  className={cn('size-4', isBookmarked && 'fill-current')}
                  aria-hidden="true"
                />
                <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleShare()}
                className={cn(
                  shareCopied &&
                    'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text',
                )}
              >
                {shareCopied ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Share2 className="size-4" aria-hidden="true" />
                )}
                <span>{shareCopied ? 'Link Copied' : 'Share'}</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowReportForm((v) => !v)}
              >
                <Flag className="size-3.5" aria-hidden="true" />
                <span>Report</span>
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={handleClose} className="flex-1 sm:flex-initial">
                Close
              </Button>
              <Button
                variant="accent"
                className="flex-1 sm:flex-initial"
                onClick={() => void downloadMaterial(previewMaterial)}
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Download</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
