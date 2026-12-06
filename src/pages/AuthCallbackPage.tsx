import type { EmailOtpType } from '@supabase/supabase-js'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { PageContainer } from '@/components/layout'
import { Button, Card, CardContent } from '@/components/ui'
import { useAuth } from '@/features/auth'
import {
  clearPostOAuthNextPath,
  mapCallbackAuthError,
  peekPostOAuthNextPath,
} from '@/features/auth/googleOAuth'
import { formatSupabaseError, supabase } from '@/lib/supabase'

function getUrlAuthError(): string | null {
  const search = new URLSearchParams(window.location.search)
  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash
  const hash = new URLSearchParams(hashRaw)
  const errorCode = search.get('error_code') || hash.get('error_code') || search.get('error') || hash.get('error')
  const rawDesc =
    search.get('error_description') ||
    hash.get('error_description') ||
    search.get('error') ||
    hash.get('error')

  return mapCallbackAuthError(errorCode, rawDesc)
}

export function AuthCallbackPage() {
  const {
    user,
    profile,
    profileCompleted,
    loading,
    profileLoading,
    authError,
  } = useAuth()
  const [callbackError, setCallbackError] = useState<string | null>(
    getUrlAuthError,
  )
  const [postAuthPath] = useState<string | null>(() => peekPostOAuthNextPath())
  const [exchanging, setExchanging] = useState(false)

  useEffect(() => {
    if (callbackError || (user && profile)) {
      clearPostOAuthNextPath()
    }
  }, [callbackError, user, profile])

  useEffect(() => {
    const client = supabase
    if (!client) return

    const params = new URLSearchParams(window.location.search)
    const tokenHash = params.get('token_hash')
    const type = params.get('type') as EmailOtpType | null

    if (!tokenHash || !type) return

    let cancelled = false
    Promise.resolve().then(async () => {
      if (!cancelled) setExchanging(true)
      try {
        const { error } = await client.auth.verifyOtp({
          token_hash: tokenHash,
          type,
        })
        if (error) throw error
      } catch (err) {
        if (!cancelled) {
          setCallbackError(
            formatSupabaseError(
              err,
              'Authentication callback could not be completed.',
            ),
          )
        }
      } finally {
        if (!cancelled) setExchanging(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  if (!loading && !exchanging && user && !profileLoading && profile) {
    const destination = profileCompleted
      ? (postAuthPath ?? '/dashboard')
      : '/onboarding'
    return <Navigate to={destination} replace />
  }

  return (
    <PageContainer
      eyebrow="Verification"
      title="Completing Sign-In"
      description="Confirming your Supabase Auth session and loading your student profile."
    >
      <div className="mx-auto max-w-md">
        <Card>
          <CardContent className="space-y-4 p-6">
            {callbackError || (!loading && !exchanging && !user) ? (
              <>
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-foreground"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <span>
                    {callbackError ??
                      authError ??
                      'No active verification or Google sign-in session was found. Please sign in again.'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="accent" size="sm">
                    <Link to="/login">Return to Login</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/get-started">Sign Up Again</Link>
                  </Button>
                </div>
              </>
            ) : (
              <div
                role="progressbar"
                aria-label="Verifying session with Supabase"
                className="flex items-center justify-center gap-2.5 py-4 text-sm text-muted-foreground"
              >
                <Loader2
                  className="size-4 animate-spin text-brand-accent-text"
                  aria-hidden="true"
                />
                <span>Verifying session with Supabase...</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
