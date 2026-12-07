import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card, CardContent } from '@/components/ui'
import { useDashboard } from '@/features/dashboard/dashboard-store'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { ResourceCard } from '@/features/dashboard/ResourceCard'

export interface DashboardCategoryPageProps {
  categorySlug: string
  title: string
  description: string
}

export function DashboardCategoryPage({
  categorySlug,
  title,
  description,
}: DashboardCategoryPageProps) {
  const { catalog, materials, loading } = useDashboard()
  const matchedCategory = catalog.resourceCategories.find(
    (c) => c.slug === categorySlug,
  )
  const items = materials.filter((item) => item.categorySlug === categorySlug)
  const uploadHref = matchedCategory
    ? `/dashboard/upload?category=${matchedCategory.slug}`
    : '/dashboard/upload'

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Category Library"
        title={matchedCategory?.name ?? title}
        description={matchedCategory?.description ?? description}
        actions={
          <Button asChild variant="accent" className="w-full sm:w-auto">
            <Link to={uploadHref}>Upload {matchedCategory?.name ?? title}</Link>
          </Button>
        }
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
            <Loader2
              className="size-4 animate-spin text-brand-accent-text"
              aria-hidden="true"
            />
            <span>Loading {(matchedCategory?.name ?? title).toLowerCase()}...</span>
          </CardContent>
        </Card>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((resource, index) => (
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
            <p className="text-sm font-medium text-foreground">
              No {(matchedCategory?.name ?? title).toLowerCase()} uploaded yet.
            </p>
            <Button asChild variant="accent" size="sm">
              <Link to={uploadHref}>
                Upload First {matchedCategory?.name ?? title}
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
