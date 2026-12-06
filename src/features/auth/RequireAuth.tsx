import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'

export interface RequireAuthProps {
  children: ReactNode
}

export function RequireAuth({ children }: RequireAuthProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
        <div
          role="status"
          className="inline-flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-3.5 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
          <span>Verifying student session...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    const redirectTarget = `${location.pathname}${location.search}`
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: redirectTarget }}
      />
    )
  }

  return <>{children}</>
}
