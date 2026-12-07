import { Loader2, UploadCloud } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card, CardContent } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'

export function DashboardUploadsPage() {
  const { user } = useAuth()
  const { materials, loading } = useDashboard()
  const myUploads = materials.filter((item) => item.uploaderId === user?.id)

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Contributor History"
        title="My Uploads"
        description="Study materials uploaded by your student account to Supabase Storage."
        actions={
          <Button asChild variant="accent" className="w-full sm:w-auto">
            <Link to="/dashboard/upload">
              <UploadCloud className="size-4" aria-hidden="true" />
              New Upload
            </Link>
          </Button>
        }
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
            <span>Loading your uploaded materials...</span>
          </CardContent>
        </Card>
      ) : myUploads.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {myUploads.map((resource, index) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              showDelete
              className={index >= 3 ? 'defer-card' : undefined}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="space-y-3 p-8 text-center">
            <p className="text-sm font-medium text-foreground">No uploads yet</p>
            <p className="text-xs text-muted-foreground">
              Share your unit notes, solved assignments, or PYQs with your classmates.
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
