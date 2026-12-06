import { AlertTriangle, Loader2, LogOut, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Button, Card, CardContent } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { sanitizeInternalRoutePath } from '@/lib/security'

export interface RequireAuthProps {
  children: ReactNode
  requireCompletedProfile?: boolean
  redirectIfCompleted?: boolean
}

export function RequireAuth({
  children,
  requireCompletedProfile = true,
  redirectIfCompleted = false,
}: RequireAuthProps) {
  const {
    user,
    profile,
    profileCompleted,
    loading,
    profileLoading,
    authError,
    refreshProfile,
    signOut,
  } = useAuth()
  const location = useLocation()

  if (loading || (Boolean(user) && profileLoading && !profile)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
        <div
          role="status"
          className="inline-flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-3.5 text-sm text-muted-foreground"
        >
          <Loader2
            className="size-4 animate-spin text-brand-accent-text"
            aria-hidden="true"
          />
          <span>
            {loading
              ? 'Verifying student session...'
              : 'Loading your academic profile...'}
          </span>
        </div>
      </div>
    )
  }

  if (!user) {
    const redirectTarget = sanitizeInternalRoutePath(
      `${location.pathname}${location.search}`,
      '/dashboard',
    )
    return <Navigate to="/login" replace state={{ from: redirectTarget }} />
  }

  if (!profile && authError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 p-6 text-sm">
            <div className="flex items-start gap-2.5 text-destructive">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Unable to load student profile</p>
                <p className="mt-1 text-xs text-muted-foreground">{authError}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="accent"
                size="sm"
                onClick={() => void refreshProfile()}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void signOut()}
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (redirectIfCompleted && profileCompleted) {
    return <Navigate to="/dashboard" replace />
  }

  if (requireCompletedProfile && !profileCompleted) {
    return (
      <Navigate
        to="/onboarding"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <>{children}</>
}
