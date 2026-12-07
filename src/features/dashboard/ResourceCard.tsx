import {
  Bookmark,
  Calendar,
  Check,
  Download,
  Eye,
  FileText,
  Lock,
  Share2,
  ThumbsUp,
  Trash2,
  User,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import type { StudyMaterialItem } from '@/features/materials'
import { shareStudyResource } from '@/lib/share'
import { cn } from '@/lib/utils'

export interface ResourceCardProps {
  resource: StudyMaterialItem
  className?: string
  showDelete?: boolean
}

/**
 * Live academic resource card backed by Supabase PostgreSQL & Storage.
 */
export function ResourceCard({
  resource,
  className,
  showDelete = false,
}: ResourceCardProps) {
  const { user } = useAuth()
  const {
    bookmarkedIds,
    votedIds,
    openPreview,
    downloadMaterial,
    toggleBookmark,
    toggleVote,
    removeMaterial,
  } = useDashboard()

  const [deleting, setDeleting] = useState(false)
  const [sharedCopied, setSharedCopied] = useState(false)
  const isBookmarked = bookmarkedIds.includes(resource.id)
  const isVoted = votedIds.includes(resource.id)
  const isOwner = user?.id === resource.uploaderId

  const handleShare = async () => {
    const params = new URLSearchParams()
    if (resource.subjectId) params.set('subject', resource.subjectId)
    if (resource.categorySlug) params.set('category', resource.categorySlug)
    const shareUrl = `${window.location.origin}/explore?${params.toString()}`
    const outcome = await shareStudyResource({
      title: resource.title,
      subjectCode: resource.subjectCode,
      subjectName: resource.subjectName,
      url: shareUrl,
    })
    if (outcome === 'copied') {
      setSharedCopied(true)
      window.setTimeout(() => setSharedCopied(false), 1800)
    }
  }

  const handleDelete = async () => {
    if (!isOwner || deleting) return
    setDeleting(true)
    try {
      await removeMaterial(resource)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Card
      interactive
      spotlight
      spotlightRadius={175}
      spotlightIntensity="subtle"
      className={cn('flex flex-col justify-between', className)}
    >
      <CardHeader className="gap-3 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="accent" className="font-mono text-[11px]">
              <FileText className="size-3" aria-hidden="true" />
              {resource.fileExtensionLabel} · {resource.fileSizeLabel}
            </Badge>
            <Badge variant="secondary">{resource.categoryLabel}</Badge>
            {resource.visibility === 'community' ? (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <Users className="size-3" aria-hidden="true" />
                Community
              </Badge>
            ) : resource.visibility === 'private' ? (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <Lock className="size-3" aria-hidden="true" />
                Private
              </Badge>
            ) : null}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={isVoted}
              aria-label={
                isVoted
                  ? `Remove upvote for ${resource.title}`
                  : `Upvote ${resource.title}`
              }
              onClick={() => void toggleVote(resource)}
              className={cn(
                'min-h-11 gap-1.5 rounded-xl border px-3 text-xs sm:min-h-9 sm:px-2.5',
                isVoted
                  ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                  : 'border-transparent text-muted-foreground [@media(hover:hover)]:hover:border-border [@media(hover:hover)]:hover:text-foreground',
              )}
            >
              <ThumbsUp className="size-3.5" aria-hidden="true" />
              <span className="font-mono">{resource.upvoteCount}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              aria-pressed={isBookmarked}
              aria-label={
                isBookmarked
                  ? `Remove bookmark for ${resource.title}`
                  : `Bookmark ${resource.title}`
              }
              onClick={() => void toggleBookmark(resource)}
              className={cn(
                'size-11 rounded-xl border sm:size-9',
                isBookmarked
                  ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                  : 'border-transparent text-muted-foreground [@media(hover:hover)]:hover:border-border [@media(hover:hover)]:hover:text-foreground',
              )}
            >
              <Bookmark
                className={cn('size-4', isBookmarked && 'fill-current')}
                aria-hidden="true"
              />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              aria-label={
                sharedCopied
                  ? `Copied link for ${resource.title}`
                  : `Share ${resource.title}`
              }
              onClick={() => void handleShare()}
              className={cn(
                'size-11 rounded-xl border sm:size-9',
                sharedCopied
                  ? 'border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                  : 'border-transparent text-muted-foreground [@media(hover:hover)]:hover:border-border [@media(hover:hover)]:hover:text-foreground',
              )}
            >
              {sharedCopied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Share2 className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        <div className="min-w-0 space-y-1">
          <CardTitle as="h3" className="text-base leading-snug">
            {resource.title}
          </CardTitle>
          <p className="text-xs font-medium text-muted-foreground">
            <span className="font-mono text-foreground/85">{resource.subjectCode}</span>
            {' · '}
            {resource.subjectName}
            {resource.unitNumber !== null ? ` · Unit ${resource.unitNumber}` : ''}
          </p>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pb-4">
        {resource.description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {resource.description}
          </p>
        ) : (
          <p className="text-xs italic text-muted-foreground">
            {resource.unitTitle ?? resource.fileName}
          </p>
        )}

        {resource.communities.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {resource.communities.slice(0, 2).map((community) => (
              <Badge key={community.id} variant="outline" className="text-[11px]">
                {community.name}
              </Badge>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <User className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{resource.uploaderName}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{resource.uploadDateLabel}</span>
          </span>
          <span className="font-mono">{resource.downloadCount} downloads</span>
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3.5 sm:flex-nowrap sm:px-5">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => openPreview(resource)}
        >
          <Eye className="size-3.5" aria-hidden="true" />
          <span>Preview</span>
        </Button>
        <Button
          variant="default"
          size="sm"
          className="flex-1"
          onClick={() => void downloadMaterial(resource)}
        >
          <Download className="size-3.5" aria-hidden="true" />
          <span>Download</span>
        </Button>
        {showDelete && isOwner ? (
          <Button
            variant="outline"
            size="icon"
            disabled={deleting}
            onClick={() => void handleDelete()}
            aria-label={`Delete ${resource.title}`}
            className="shrink-0 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  )
}
