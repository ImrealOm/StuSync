import type { EmailOtpType } from '@supabase/supabase-js'
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageContainer } from '@/components/layout'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { validateStrongPassword } from '@/lib/security'
import { formatSupabaseError, supabase } from '@/lib/supabase'

export function ResetPasswordPage() {
  const {
    user,
    profileCompleted,
    loading,
    authError,
    isRecoverySession,
    updatePassword,
  } = useAuth()
  const navigate = useNavigate()

  const [exchangingToken, setExchangingToken] = useState(false)
  const [tokenError, setTokenError] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | undefined>()
  const [confirmError, setConfirmError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [updated, setUpdated] = useState(false)

  useEffect(() => {
    const client = supabase
    if (!client) return

    const params = new URLSearchParams(window.location.search)
    const tokenHash = params.get('token_hash')
    const type = params.get('type') as EmailOtpType | null

    if (!tokenHash || !type) return

    let cancelled = false
    Promise.resolve().then(async () => {
      if (!cancelled) setExchangingToken(true)
      try {
        const { error } = await client.auth.verifyOtp({
          token_hash: tokenHash,
          type,
        })
        if (error) throw error
      } catch (err) {
        if (!cancelled) {
          setTokenError(
            formatSupabaseError(
              err,
              'Password recovery link is invalid or has expired.',
            ),
          )
        }
      } finally {
        if (!cancelled) setExchangingToken(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  const validateNewPassword = (value = newPassword): string | undefined =>
    validateStrongPassword(value)

  const validateConfirmPassword = (
    value = confirmPassword,
    target = newPassword,
  ): string | undefined => {
    if (!value) {
      return 'Confirm your new password.'
    }
    if (value !== target) {
      return 'Passwords do not match.'
    }
    return undefined
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)

    const pErr = validateNewPassword()
    const cErr = validateConfirmPassword()
    setPasswordError(pErr)
    setConfirmError(cErr)
    if (pErr || cErr) return

    setSubmitting(true)
    try {
      const result = await updatePassword(newPassword)
      if (!result.ok) {
        setSubmitError(result.error ?? 'Failed to update password.')
        return
      }
      setUpdated(true)
    } finally {
      setSubmitting(false)
    }
  }

  const canReset = Boolean(user) || isRecoverySession
  const nextDestination = profileCompleted ? '/dashboard' : '/onboarding'

  return (
    <PageContainer
      eyebrow="Account Recovery"
      title="Set a New Password"
      description="Choose a strong new password for your StuSync student account."
      actions={
        <Button asChild variant="outline">
          <Link to="/login">Back to Login</Link>
        </Button>
      }
    >
      <div className="mx-auto max-w-lg">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-brand-accent-text" aria-hidden="true" />
              <CardTitle as="h2">Password Reset</CardTitle>
            </div>
            <CardDescription>
              Updated credentials take effect immediately in Supabase Auth.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {loading || exchangingToken ? (
              <div
                role="status"
                className="flex items-center gap-2.5 p-4 text-sm text-muted-foreground"
              >
                <Loader2
                  className="size-4 animate-spin text-brand-accent-text"
                  aria-hidden="true"
                />
                <span>Verifying password recovery link...</span>
              </div>
            ) : tokenError || !canReset ? (
              <div className="space-y-4">
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-foreground"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <span>
                    {tokenError ??
                      authError ??
                      'No active recovery session detected. Password reset links are single-use and expire after a short window.'}
                  </span>
                </div>
                <Button asChild variant="accent" className="w-full">
                  <Link to="/forgot-password">Request New Reset Link</Link>
                </Button>
              </div>
            ) : updated ? (
              <div className="space-y-4">
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-4 text-xs text-brand-accent-text"
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Your password has been updated cleanly. You can continue into
                    your workspace.
                  </span>
                </div>
                <Button
                  type="button"
                  variant="accent"
                  className="w-full"
                  onClick={() => navigate(nextDestination, { replace: true })}
                >
                  {profileCompleted ? 'Go to Dashboard' : 'Continue to Onboarding'}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {submitError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-foreground"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                    <span>{submitError}</span>
                  </div>
                ) : null}

                <InputField
                  label="New password"
                  name="new_password"
                  type="password"
                  autoComplete="new-password"
                  showPasswordToggle
                  hint="Minimum 8 characters, including letters and a number."
                  value={newPassword}
                  onChange={(event) => {
                    const next = event.target.value
                    setNewPassword(next)
                    if (passwordError) {
                      setPasswordError(validateNewPassword(next))
                    }
                  }}
                  onBlur={() => setPasswordError(validateNewPassword())}
                  error={passwordError}
                  minLength={8}
                  required
                />

                <InputField
                  label="Confirm new password"
                  name="confirm_new_password"
                  type="password"
                  autoComplete="new-password"
                  showPasswordToggle
                  value={confirmPassword}
                  onChange={(event) => {
                    const next = event.target.value
                    setConfirmPassword(next)
                    if (confirmError) {
                      setConfirmError(validateConfirmPassword(next, newPassword))
                    }
                  }}
                  onBlur={() => setConfirmError(validateConfirmPassword())}
                  error={confirmError}
                  required
                />

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  className="w-full"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
