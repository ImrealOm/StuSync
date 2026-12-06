import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card, CardContent } from '@/components/ui'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'
import type { MaterialCategoryDb } from '@/types/database'

export interface DashboardCategoryPageProps {
  category: MaterialCategoryDb
  title: string
  description: string
}

export function DashboardCategoryPage({
  category,
  title,
  description,
}: DashboardCategoryPageProps) {
  const { materials, loading } = useDashboard()
  const items = materials.filter((item) => item.category === category)

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Category Library"
        title={title}
        description={description}
        actions={
          <Button asChild variant="accent">
            <Link to={`/dashboard/upload?category=${category}`}>Upload {title}</Link>
          </Button>
        }
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
            <span>Loading {title.toLowerCase()}...</span>
          </CardContent>
        </Card>
      ) : items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="space-y-3 p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No {title.toLowerCase()} uploaded yet.
            </p>
            <Button asChild variant="accent" size="sm">
              <Link to={`/dashboard/upload?category=${category}`}>
                Upload First {title}
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
