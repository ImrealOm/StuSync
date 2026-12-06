import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageContainer } from '@/components/layout'
import { Button, Card, CardContent } from '@/components/ui'

export interface NotFoundPageProps {
  homeTo?: string
  exploreTo?: string
}

export function NotFoundPage({
  homeTo = '/',
  exploreTo = '/explore',
}: NotFoundPageProps) {
  return (
    <PageContainer
      eyebrow="404"
      title="Page Not Found"
      description="The route you requested does not exist in StuSync."
    >
      <Card className="mx-auto max-w-lg text-center">
        <CardContent className="space-y-5 p-8">
          <div
            id="dashboard-page-title"
            tabIndex={-1}
            className="mx-auto flex size-12 items-center justify-center rounded-xl border border-border bg-background text-brand-accent-text"
          >
            <Compass className="size-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">
            Return home or open the resource explorer.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="accent">
              <Link to={homeTo}>Go Back Home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={exploreTo}>Explore Resources</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
