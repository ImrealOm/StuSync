import {
  AlertTriangle,
  Loader2,
  MailCheck,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { PageContainer } from '@/components/layout'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
} from '@/components/ui'
import { supabaseConfigStatus } from '@/config/env'
import { useAuth } from '@/features/auth'
import {
  fetchGoogleProviderStatus,
  type GoogleProviderStatus,
} from '@/features/auth/googleOAuth'

export interface AuthPageProps {
  mode?: 'login' | 'signup'
}

interface LocationState {
  from?: string
}

interface AuthFieldErrors {
  fullName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

function GoogleMark() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

export function AuthPage({ mode = 'login' }: AuthPageProps) {
  const {
    user,
    profile,
    profileCompleted,
    loading,
    profileLoading,
    authError,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resendConfirmationEmail,
  } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTarget =
    (location.state as LocationState | null)?.from || '/dashboard'

  const isSignup = mode === 'signup'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [googleSubmitting, setGoogleSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)
  const [confirmationEmailSent, setConfirmationEmailSent] = useState<string | null>(
    null,
  )
  const [resendNotice, setResendNotice] = useState<string | null>(null)
  const [googleStatus, setGoogleStatus] = useState<GoogleProviderStatus | null>(
    null,
  )

  useEffect(() => {
    if (!isConfigured) return
    let cancelled = false

    void fetchGoogleProviderStatus().then((status) => {
      if (!cancelled) {
        setGoogleStatus(status)
      }
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured])

  const validateSingleField = (
    field: keyof AuthFieldErrors,
    overrides?: {
      fullName?: string
      email?: string
      password?: string
      confirmPassword?: string
    },
  ): string | undefined => {
    const curName = overrides?.fullName ?? fullName
    const curEmail = overrides?.email ?? email
    const curPassword = overrides?.password ?? password
    const curConfirm = overrides?.confirmPassword ?? confirmPassword

    if (field === 'fullName' && isSignup) {
      if (curName.trim().length < 2) {
        return 'Enter your full name (at least 2 characters).'
      }
      return undefined
    }
    if (field === 'email') {
      if (!isValidEmail(curEmail)) {
        return 'Enter a valid email address (for example, name@college.edu).'
      }
      return undefined
    }
    if (field === 'password') {
      if (isSignup && curPassword.length < 8) {
        return 'Password must be at least 8 characters long.'
      }
      if (!isSignup && curPassword.length === 0) {
        return 'Enter your account password.'
      }
      return undefined
    }
    if (field === 'confirmPassword' && isSignup) {
      if (!curConfirm) {
        return 'Confirm your password.'
      }
      if (curConfirm !== curPassword) {
        return 'Passwords do not match.'
      }
      return undefined
    }
    return undefined
  }

  const handleFieldBlur = (field: keyof AuthFieldErrors) => {
    const err = validateSingleField(field)
    setFieldErrors((prev) => ({ ...prev, [field]: err }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setResendNotice(null)
    setUnconfirmedEmail(null)

    const nextErrors: AuthFieldErrors = {
      fullName: validateSingleField('fullName'),
      email: validateSingleField('email'),
      password: validateSingleField('password'),
      confirmPassword: validateSingleField('confirmPassword'),
    }
    setFieldErrors(nextErrors)

    const hasErrors = Object.values(nextErrors).some(Boolean)
    if (hasErrors) {
      return
    }

    setSubmitting(true)
    try {
      if (isSignup) {
        const result = await signUpWithEmail({
          email,
          password,
          fullName,
        })
        if (!result.ok) {
          setErrorMessage(result.error ?? 'Could not create student account.')
          return
        }
        if (result.needsEmailConfirmation) {
          setConfirmationEmailSent(email.trim())
          return
        }
        navigate('/onboarding', { replace: true })
      } else {
        const result = await signInWithEmail(email, password)
        if (!result.ok) {
          setErrorMessage(result.error ?? 'Could not sign in.')
          if (result.emailNotConfirmed) {
            setUnconfirmedEmail(email.trim())
          }
          return
        }
        navigate(redirectTarget, { replace: true })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleAuth = async () => {
    setErrorMessage(null)
    setResendNotice(null)
    setGoogleSubmitting(true)
    try {
      const result = await signInWithGoogle(redirectTarget)
      if (!result.ok && result.error) {
        setErrorMessage(result.error)
      }
    } finally {
      setGoogleSubmitting(false)
    }
  }

  const handleResendConfirmation = async (targetEmail: string) => {
    setResendNotice(null)
    setErrorMessage(null)
    const result = await resendConfirmationEmail(targetEmail)
    if (result.ok) {
      setResendNotice(
        `Verification link sent to ${targetEmail}. Check your inbox and spam folder.`,
      )
    } else {
      setErrorMessage(result.error ?? 'Unable to resend confirmation email.')
    }
  }

  // Redirect already authenticated users cleanly once session & profile finish loading
  if (!loading && user && !profileLoading && profile) {
    const destination = profileCompleted ? redirectTarget : '/onboarding'
    return <Navigate to={destination} replace />
  }

  return (
    <PageContainer
      eyebrow="Student Account"
      title={isSignup ? 'Create Your Student Account' : 'Student Login'}
      description={
        isSignup
          ? 'Register with Supabase Auth, verify your email, and set up your college, course, branch, and semester.'
          : 'Sign in with your Supabase Auth credentials or Google to access your academic workspace.'
      }
      actions={
        <Button asChild variant="outline">
          <Link to="/explore">Explore Resources</Link>
        </Button>
      }
    >
      <div className="mx-auto max-w-lg space-y-4">
        {!isConfigured ? (
          <Card>
            <CardContent className="flex items-start gap-3 p-5 text-xs">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold text-destructive">
                  {supabaseConfigStatus.errorMessage ?? 'Supabase not configured'}
                </p>
                <p className="text-muted-foreground">{supabaseConfigStatus.hint}</p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {loading || (user && profileLoading) ? (
          <Card>
            <CardContent className="flex items-center justify-center gap-2.5 p-8 text-sm text-muted-foreground">
              <Loader2
                className="size-4 animate-spin text-brand-accent-text"
                aria-hidden="true"
              />
              <span>Restoring your student session...</span>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck
                    className="size-4 text-brand-accent-text"
                    aria-hidden="true"
                  />
                  <CardTitle as="h2">
                    {isSignup ? 'Get Started Free' : 'Sign in to StuSync'}
                  </CardTitle>
                </span>
                <Badge variant={isConfigured ? 'accent' : 'outline'}>
                  {isConfigured ? 'Supabase Auth' : 'Setup Needed'}
                </Badge>
              </div>
              <CardDescription>
                {isSignup
                  ? 'Passwords are hashed and managed solely by Supabase Auth — never stored in custom tables.'
                  : 'Persistent sessions automatically restore across reloads while protected routes check your profile.'}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {confirmationEmailSent ? (
                <div
                  role="status"
                  className="space-y-3 rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-4 text-xs"
                >
                  <div className="flex items-start gap-2.5 text-brand-accent-text">
                    <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Verify your email to begin academic onboarding
                      </p>
                      <p className="text-foreground/90">
                        We sent a verification link to{' '}
                        <span className="font-mono">{confirmationEmailSent}</span>.
                        Click the link in your inbox to verify your account and continue to
                        onboarding.
                      </p>
                    </div>
                  </div>
                  {resendNotice ? (
                    <p className="text-brand-accent-text">{resendNotice}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleResendConfirmation(confirmationEmailSent)}
                    >
                      Resend Verification Email
                    </Button>
                    <Button asChild variant="accent" size="sm">
                      <Link to="/login">Back to Login</Link>
                    </Button>
                  </div>
                </div>
              ) : null}

              {errorMessage || authError ? (
                <div
                  role="alert"
                  className="space-y-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-foreground"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                    <span>{errorMessage ?? authError}</span>
                  </div>
                  {unconfirmedEmail ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleResendConfirmation(unconfirmedEmail)}
                    >
                      Resend Verification Email
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {resendNotice && !confirmationEmailSent ? (
                <div
                  role="status"
                  className="rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-3.5 text-xs text-brand-accent-text"
                >
                  {resendNotice}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {isSignup ? (
                  <InputField
                    label="Full name"
                    name="full_name"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    value={fullName}
                    onChange={(event) => {
                      const next = event.target.value
                      setFullName(next)
                      if (fieldErrors.fullName) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          fullName: validateSingleField('fullName', { fullName: next }),
                        }))
                      }
                    }}
                    onBlur={() => handleFieldBlur('fullName')}
                    error={fieldErrors.fullName}
                    placeholder="e.g., Aarav Kulkarni"
                    required
                  />
                ) : null}

                <InputField
                  label="Email address"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={email}
                  onChange={(event) => {
                    const next = event.target.value
                    setEmail(next)
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        email: validateSingleField('email', { email: next }),
                      }))
                    }
                  }}
                  onBlur={() => handleFieldBlur('email')}
                  error={fieldErrors.email}
                  placeholder="student@college.edu"
                  required
                />

                <InputField
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  enterKeyHint={isSignup ? 'next' : 'done'}
                  showPasswordToggle
                  value={password}
                  onChange={(event) => {
                    const next = event.target.value
                    setPassword(next)
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        password: validateSingleField('password', { password: next }),
                      }))
                    }
                  }}
                  onBlur={() => handleFieldBlur('password')}
                  error={fieldErrors.password}
                  hint={isSignup ? 'Minimum 8 characters required.' : undefined}
                  placeholder="••••••••"
                  minLength={isSignup ? 8 : undefined}
                  required
                />

                {isSignup ? (
                  <InputField
                    label="Confirm password"
                    name="confirm_password"
                    type="password"
                    autoComplete="new-password"
                    enterKeyHint="done"
                    showPasswordToggle
                    value={confirmPassword}
                    onChange={(event) => {
                      const next = event.target.value
                      setConfirmPassword(next)
                      if (fieldErrors.confirmPassword) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          confirmPassword: validateSingleField('confirmPassword', {
                            confirmPassword: next,
                          }),
                        }))
                      }
                    }}
                    onBlur={() => handleFieldBlur('confirmPassword')}
                    error={fieldErrors.confirmPassword}
                    placeholder="Re-enter your password"
                    required
                  />
                ) : (
                  <div className="flex justify-end">
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-brand-accent-text hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="accent"
                  className="w-full"
                  disabled={submitting || !isConfigured}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      <span>
                        {isSignup ? 'Creating Account...' : 'Signing In...'}
                      </span>
                    </>
                  ) : (
                    <span>
                      {isSignup ? 'Create Free Student Account' : 'Sign In'}
                    </span>
                  )}
                </Button>
              </form>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase">
                  <span className="bg-card px-2.5 text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={googleSubmitting || !isConfigured}
                  onClick={() => void handleGoogleAuth()}
                >
                  {googleSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      <span>Connecting to Google...</span>
                    </>
                  ) : (
                    <>
                      <GoogleMark />
                      <span>Continue with Google (Free OAuth)</span>
                    </>
                  )}
                </Button>

                {googleStatus?.enabled === false ? (
                  <p className="rounded-xl border border-border bg-background/70 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                    Google Sign-In needs Supabase provider setup first (Dashboard{' '}
                    <span className="font-mono text-foreground">
                      Authentication &rarr; Sign In / Providers &rarr; Google
                    </span>
                    ). Callback URI:{' '}
                    <code className="break-all font-mono text-foreground">
                      {googleStatus.callbackUrl}
                    </code>
                  </p>
                ) : null}
              </div>

              <div className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
                {isSignup ? (
                  <>
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="font-medium text-foreground hover:underline"
                    >
                      Login
                    </Link>
                  </>
                ) : (
                  <>
                    New to StuSync?{' '}
                    <Link
                      to="/get-started"
                      className="font-medium text-foreground hover:underline"
                    >
                      Create Free Account
                    </Link>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  )
}
