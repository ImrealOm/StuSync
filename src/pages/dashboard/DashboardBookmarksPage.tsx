import { Bookmark, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card, CardContent } from '@/components/ui'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'

export function DashboardBookmarksPage() {
  const { materials, bookmarkedIds, loading } = useDashboard()
  const saved = materials.filter((item) => bookmarkedIds.includes(item.id))

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Saved Study Material"
        title="Bookmarks"
        description="Resources bookmarked in your Supabase profile for quick exam revision."
        actions={
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link to="/dashboard/explore">Explore More</Link>
          </Button>
        }
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
            <span>Loading saved bookmarks...</span>
          </CardContent>
        </Card>
      ) : saved.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {saved.map((resource, index) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              className={index >= 3 ? 'defer-card' : undefined}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground">
              <Bookmark className="size-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-foreground">No bookmarks saved yet</p>
            <p className="text-xs text-muted-foreground">
              Click the bookmark button on any resource card to save it to your account.
            </p>
            <Button asChild variant="accent" size="sm">
              <Link to="/dashboard/explore">Browse Resources</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
