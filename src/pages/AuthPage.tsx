import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  ShieldCheck,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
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

export interface AuthPageProps {
  mode?: 'login' | 'signup'
}

interface LocationState {
  from?: string
}

export function AuthPage({ mode = 'login' }: AuthPageProps) {
  const {
    user,
    profile,
    loading,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    resendConfirmationEmail,
    signOut,
  } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTarget =
    (location.state as LocationState | null)?.from || '/dashboard'

  const isSignup = mode === 'signup'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [confirmationEmailSent, setConfirmationEmailSent] = useState<string | null>(null)
  const [resendNotice, setResendNotice] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setResendNotice(null)
    setSubmitting(true)

    try {
      if (isSignup) {
        if (password.length < 8) {
          setErrorMessage('Password must be at least 8 characters long.')
          return
        }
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
        navigate('/dashboard/profile', { replace: true })
      } else {
        const result = await signInWithEmail(email, password)
        if (!result.ok) {
          setErrorMessage(result.error ?? 'Could not sign in.')
          return
        }
        navigate(redirectTarget, { replace: true })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleResendConfirmation = async () => {
    if (!confirmationEmailSent) return
    setResendNotice(null)
    setErrorMessage(null)
    const result = await resendConfirmationEmail(confirmationEmailSent)
    if (result.ok) {
      setResendNotice(`Confirmation email re-sent to ${confirmationEmailSent}.`)
    } else {
      setErrorMessage(result.error ?? 'Unable to resend confirmation email.')
    }
  }

  return (
    <PageContainer
      eyebrow="Student Account"
      title={isSignup ? 'Create Your Free Student Account' : 'Student Login'}
      description={
        isSignup
          ? 'Join your college community to upload study materials, request missing notes, and collaborate with peers.'
          : 'Sign in with your Supabase Auth credentials to contribute study materials, upvote notes, and save bookmarks.'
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

        {loading ? (
          <Card>
            <CardContent className="flex items-center justify-center gap-2.5 p-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-brand-accent-text" aria-hidden="true" />
              <span>Checking active session...</span>
            </CardContent>
          </Card>
        ) : user ? (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-brand-accent-text" aria-hidden="true" />
                  <CardTitle as="h2">Signed In</CardTitle>
                </span>
                <Badge variant="accent">Active Session</Badge>
              </div>
              <CardDescription>
                Signed in as{' '}
                <span className="font-medium text-foreground">
                  {profile?.fullName || user.email}
                </span>
                {user.email ? ` (${user.email})` : ''}.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button asChild variant="accent" className="flex-1">
                <Link to={redirectTarget}>
                  <span>Open Student Workspace</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void signOut()}
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4 text-brand-accent-text" aria-hidden="true" />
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
                  ? 'Your profile and uploaded materials are secured with Supabase Auth and PostgreSQL Row Level Security.'
                  : 'Enter your registered email and password to access your student workspace.'}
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
                      <p className="font-semibold">Confirm your email to complete sign-up</p>
                      <p className="text-foreground/90">
                        We sent a confirmation link to{' '}
                        <span className="font-mono">{confirmationEmailSent}</span>. Open the
                        link in your inbox, then return here to sign in.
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
                      onClick={() => void handleResendConfirmation()}
                    >
                      Resend Confirmation Email
                    </Button>
                    <Button asChild variant="accent" size="sm">
                      <Link to="/login">Go to Login</Link>
                    </Button>
                  </div>
                </div>
              ) : null}

              {errorMessage ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-foreground"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignup ? (
                  <InputField
                    label="Full name"
                    name="full_name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="e.g., Aarav Kulkarni"
                    required
                  />
                ) : null}

                <InputField
                  label="College or personal email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="student@college.edu"
                  required
                />

                <InputField
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  hint={isSignup ? 'Minimum 8 characters required.' : undefined}
                  placeholder="••••••••"
                  minLength={isSignup ? 8 : undefined}
                  required
                />

                <Button
                  type="submit"
                  variant="accent"
                  className="w-full"
                  disabled={submitting || !isConfigured}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      <span>{isSignup ? 'Creating Account...' : 'Signing In...'}</span>
                    </>
                  ) : (
                    <span>{isSignup ? 'Create Free Student Account' : 'Sign In'}</span>
                  )}
                </Button>
              </form>

              <div className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
                {isSignup ? (
                  <>
                    Already have an account?{' '}
                    <Link to="/login" className="font-medium text-foreground hover:underline">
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
                      Get Started Free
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
