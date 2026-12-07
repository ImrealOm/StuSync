import { ArrowRight, Loader2, UploadCloud } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { PageContainer } from '@/components/layout'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { env } from '@/config/env'
import { useAuth } from '@/features/auth'

export function UploadPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <PageContainer
        eyebrow="Contribute Material"
        title="Share Study Material"
        description="Checking your student session before opening the upload workspace..."
      >
        <Card className="mx-auto max-w-xl">
          <CardContent className="flex items-center justify-center gap-2.5 p-8 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
            <span>Verifying session...</span>
          </CardContent>
        </Card>
      </PageContainer>
    )
  }

  if (user) {
    return <Navigate to="/dashboard/upload" replace />
  }

  return (
    <PageContainer
      eyebrow="Student Contribution"
      title="Share Study Material"
      description="Upload unit-wise notes, previous year question papers, assignments, and practical lab manuals for fellow students."
      actions={
        <Button asChild variant="outline">
          <Link to="/explore">Explore Resources</Link>
        </Button>
      }
    >
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <UploadCloud className="size-4 text-brand-accent-text" aria-hidden="true" />
              <CardTitle as="h2">Sign In to Upload</CardTitle>
            </span>
            <Badge variant="accent">Supabase Storage · {env.maxUploadSizeMb} MB Max</Badge>
          </div>
          <CardDescription>
            Uploads go directly to Supabase Storage bucket <code>{env.storageBucket}</code>{' '}
            and require an authenticated student account so Row Level Security protects your
            ownership.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild variant="accent" className="w-full sm:w-auto">
            <Link to="/login" state={{ from: '/dashboard/upload' }}>
              <span>Sign In to Upload</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link to="/get-started">Create Free Account</Link>
          </Button>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
