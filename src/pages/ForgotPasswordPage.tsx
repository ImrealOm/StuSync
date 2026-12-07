import { AlertTriangle, ArrowLeft, KeyRound, Loader2, MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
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

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function ForgotPasswordPage() {
  const { isConfigured, requestPasswordReset } = useAuth()

  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>(undefined)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [sentToEmail, setSentToEmail] = useState<string | null>(null)

  const validateEmail = (value = email): string | undefined => {
    if (!isValidEmail(value)) {
      return 'Enter a valid registered email address.'
    }
    return undefined
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)

    const err = validateEmail()
    setEmailError(err)
    if (err) return

    setSubmitting(true)
    try {
      const result = await requestPasswordReset(email)
      if (!result.ok) {
        setErrorMessage(
          result.error ?? 'Failed to send password reset instructions.',
        )
        return
      }
      setSentToEmail(email.trim())
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageContainer
      eyebrow="Account Recovery"
      title="Forgot Password"
      description="Enter your registered email address to receive a Supabase password recovery link."
      actions={
        <Button asChild variant="outline">
          <Link to="/login">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Login</span>
          </Link>
        </Button>
      }
    >
      <div className="mx-auto max-w-lg">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-brand-accent-text" aria-hidden="true" />
              <CardTitle as="h2">Reset Your Password</CardTitle>
            </div>
            <CardDescription>
              Clicking the link in your email will bring you directly to the password
              reset form.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {sentToEmail ? (
              <div
                role="status"
                className="space-y-2 rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-4 text-xs text-brand-accent-text"
              >
                <div className="flex items-start gap-2.5">
                  <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-semibold">Password reset link sent</p>
                    <p className="text-foreground/90">
                      If an account exists for{' '}
                      <span className="font-mono">{sentToEmail}</span>, a reset email has
                      been dispatched. Check your inbox and spam folder.
                    </p>
                  </div>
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

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <InputField
                label="Registered email address"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                value={email}
                onChange={(event) => {
                  const next = event.target.value
                  setEmail(next)
                  if (emailError) {
                    setEmailError(validateEmail(next))
                  }
                }}
                onBlur={() => setEmailError(validateEmail())}
                error={emailError}
                placeholder="student@college.edu"
                required
              />

              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full"
                disabled={submitting || !isConfigured}
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <span>Send Password Reset Email</span>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
