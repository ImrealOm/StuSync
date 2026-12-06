import type { UserIdentity } from '@supabase/supabase-js'
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  GraduationCap,
  KeyRound,
  Loader2,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/components/layout'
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
import { env, supabaseConfigStatus } from '@/config/env'
import { useAuth } from '@/features/auth'
import {
  fetchGoogleProviderStatus,
  listStudentIdentities,
  startGoogleAccountLink,
  unlinkStudentIdentity,
  type GoogleProviderStatus,
} from '@/features/auth/googleOAuth'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import { AcademicProfileForm } from '@/features/profile'
import {
  testSupabaseConnection,
  type SupabaseConnectionResult,
} from '@/lib/supabase'

export function DashboardSettingsPage() {
  const { user, signOut, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [testing, setTesting] = useState(false)
  const [connectionResult, setConnectionResult] =
    useState<SupabaseConnectionResult | null>(null)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState(false)
  const [updatingPassword, setUpdatingPassword] = useState(false)

  const [identities, setIdentities] = useState<UserIdentity[]>([])
  const [identitiesLoading, setIdentitiesLoading] = useState(true)
  const [googleStatus, setGoogleStatus] = useState<GoogleProviderStatus | null>(
    null,
  )
  const [googleActionLoading, setGoogleActionLoading] = useState(false)
  const [identityError, setIdentityError] = useState<string | null>(null)
  const [identityNotice, setIdentityNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadSignInMethods() {
      const [identityRes, providerStatus] = await Promise.all([
        listStudentIdentities(),
        fetchGoogleProviderStatus(),
      ])
      if (cancelled) return
      setIdentities(identityRes.identities)
      if (identityRes.error) {
        setIdentityError(identityRes.error)
      }
      setGoogleStatus(providerStatus)
      setIdentitiesLoading(false)
    }

    void loadSignInMethods()
    return () => {
      cancelled = true
    }
  }, [user?.id])

  const googleIdentity = identities.find(
    (identity) => identity.provider === 'google',
  )
  const emailIdentity = identities.find(
    (identity) => identity.provider === 'email',
  )
  const canUnlinkGoogle = Boolean(googleIdentity && identities.length >= 2)

  const handleLinkGoogle = async () => {
    setIdentityError(null)
    setIdentityNotice(null)
    setGoogleActionLoading(true)
    try {
      const result = await startGoogleAccountLink('/dashboard/settings')
      if (!result.ok && result.error) {
        setIdentityError(result.error)
      }
    } finally {
      setGoogleActionLoading(false)
    }
  }

  const handleUnlinkGoogle = async () => {
    if (!googleIdentity) return
    setIdentityError(null)
    setIdentityNotice(null)
    setGoogleActionLoading(true)
    try {
      const result = await unlinkStudentIdentity(googleIdentity)
      if (!result.ok) {
        setIdentityError(result.error ?? 'Could not unlink Google identity.')
        return
      }
      const refreshed = await listStudentIdentities()
      setIdentities(refreshed.identities)
      setIdentityNotice('Google sign-in was disconnected from your account.')
    } finally {
      setGoogleActionLoading(false)
    }
  }

  const handleRunConnectionTest = async () => {
    setTesting(true)
    const result = await testSupabaseConnection()
    setConnectionResult(result)
    setTesting(false)
  }

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(false)

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.')
      return
    }
    if (confirmPassword !== newPassword) {
      setPasswordError('Passwords do not match.')
      return
    }

    setUpdatingPassword(true)
    try {
      const result = await updatePassword(newPassword)
      if (!result.ok) {
        setPasswordError(result.error ?? 'Failed to update password.')
        return
      }
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess(true)
    } finally {
      setUpdatingPassword(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  const keySourceLabel =
    env.supabaseKeySource === 'publishable'
      ? 'Publishable Key (VITE_SUPABASE_PUBLISHABLE_KEY)'
      : env.supabaseKeySource === 'legacy-anon'
        ? 'Legacy Anon Key (VITE_SUPABASE_ANON_KEY)'
        : 'Not Configured'

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Workspace Preferences"
        title="Settings"
        description="Update your academic college, course, branch, and semester, manage password security, and verify Supabase connectivity."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <GraduationCap
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Academic Information</CardTitle>
              </span>
              <Link
                to="/dashboard/profile"
                className="text-xs font-medium text-brand-accent-text hover:underline"
              >
                Request missing college or branch →
              </Link>
            </div>
            <CardDescription>
              Update your college, degree course, branch, and current semester
              stored in <code>public.profiles</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AcademicProfileForm submitLabel="Update Academic Settings" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound
                className="size-4 text-brand-accent-text"
                aria-hidden="true"
              />
              <CardTitle as="h2">Password &amp; Security</CardTitle>
            </div>
            <CardDescription>
              Change your account password via Supabase Auth without leaving the
              workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordChange} className="space-y-3" noValidate>
              {passwordError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-foreground"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <span>{passwordError}</span>
                </div>
              ) : null}

              {passwordSuccess ? (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-3 text-xs text-brand-accent-text"
                >
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  <span>Password updated cleanly.</span>
                </div>
              ) : null}

              <InputField
                label="New password"
                name="settings_new_password"
                type="password"
                autoComplete="new-password"
                showPasswordToggle
                hint="Minimum 8 characters."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />

              <InputField
                label="Confirm new password"
                name="settings_confirm_password"
                type="password"
                autoComplete="new-password"
                showPasswordToggle
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <Button
                type="submit"
                variant="outline"
                disabled={updatingPassword}
              >
                {updatingPassword ? 'Updating Password...' : 'Change Password'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Settings
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Appearance</CardTitle>
              </div>
              <CardDescription>
                Switch between Obsidian Dark Mode (default), Light Mode, or OS
                System preference.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeToggle variant="segmented" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck
                    className="size-4 text-brand-accent-text"
                    aria-hidden="true"
                  />
                  <CardTitle as="h2">Student Session</CardTitle>
                </span>
                <Badge variant="accent">Authenticated</Badge>
              </div>
              <CardDescription>
                Signed in as{' '}
                <span className="font-mono text-foreground">{user?.email}</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 rounded-xl border border-border bg-background p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-foreground">
                    Connected Sign-In Methods
                  </span>
                  {googleStatus?.enabled === true ? (
                    <Badge variant="accent">Google OAuth Ready</Badge>
                  ) : googleStatus?.enabled === false ? (
                    <Badge variant="outline">Google Provider Disabled</Badge>
                  ) : null}
                </div>

                {identitiesLoading ? (
                  <p className="text-muted-foreground">
                    Checking linked authentication providers...
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={emailIdentity ? 'accent' : 'outline'}>
                      {emailIdentity
                        ? 'Email & Password: Linked'
                        : 'Email & Password: Set password on left to enable'}
                    </Badge>
                    <Badge variant={googleIdentity ? 'accent' : 'outline'}>
                      {googleIdentity ? 'Google OAuth: Connected' : 'Google OAuth: Not linked'}
                    </Badge>
                  </div>
                )}

                {identityError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-foreground"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-3.5 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                    <span>{identityError}</span>
                  </div>
                ) : null}

                {identityNotice ? (
                  <p
                    role="status"
                    className="text-xs font-medium text-brand-accent-text"
                  >
                    {identityNotice}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-2 pt-1">
                  {!googleIdentity ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={googleActionLoading || identitiesLoading}
                      onClick={() => void handleLinkGoogle()}
                    >
                      {googleActionLoading ? (
                        <>
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Connecting Google...</span>
                        </>
                      ) : (
                        <span>Connect Google Account</span>
                      )}
                    </Button>
                  ) : canUnlinkGoogle ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={googleActionLoading}
                      onClick={() => void handleUnlinkGoogle()}
                    >
                      {googleActionLoading
                        ? 'Disconnecting...'
                        : 'Disconnect Google'}
                    </Button>
                  ) : null}
                </div>
              </div>

              <Button variant="outline" onClick={() => void handleSignOut()}>
                <LogOut className="size-4" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <Database
                  className="size-4 text-brand-accent-text"
                  aria-hidden="true"
                />
                <CardTitle as="h2">Supabase Backend Connection</CardTitle>
              </span>
              <Badge variant={supabaseConfigStatus.isValid ? 'accent' : 'outline'}>
                {supabaseConfigStatus.isValid
                  ? 'Env Configured'
                  : supabaseConfigStatus.errorCode === 'forbidden_secret_key'
                    ? 'Security Blocked'
                    : 'Not Configured'}
              </Badge>
            </div>
            <CardDescription>
              Runs a real read-only query against <code>public.colleges</code>{' '}
              without simulating connectivity.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background p-3.5">
                <dt className="font-medium text-muted-foreground">Project URL</dt>
                <dd className="mt-1 truncate font-mono text-foreground">
                  {env.supabaseUrl || 'Unset'}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <dt className="font-medium text-muted-foreground">
                  Client Key Mode
                </dt>
                <dd className="mt-1 truncate text-foreground">
                  {keySourceLabel}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <dt className="font-medium text-muted-foreground">
                  Storage Bucket
                </dt>
                <dd className="mt-1 font-mono text-foreground">
                  {env.storageBucket}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="accent"
                onClick={() => void handleRunConnectionTest()}
                disabled={testing}
              >
                {testing ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Testing Connection...</span>
                  </>
                ) : (
                  <>
                    <Database className="size-4" aria-hidden="true" />
                    <span>Test Live Database Connection</span>
                  </>
                )}
              </Button>
            </div>

            {connectionResult ? (
              connectionResult.ok ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-brand-accent-border bg-brand-accent-subtle p-4 text-xs text-brand-accent-text"
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Connected to Supabase PostgreSQL (
                      {connectionResult.latencyMs} ms)
                    </p>
                    <p className="mt-1">
                      Read query against <code>public.colleges</code> succeeded (
                      {connectionResult.collegesCount}{' '}
                      {connectionResult.collegesCount === 1 ? 'row' : 'rows'}{' '}
                      visible, key mode: {connectionResult.keySource}).
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-foreground"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold text-destructive">
                      Connection Failed ({connectionResult.stage}
                      {connectionResult.code ? ` · ${connectionResult.code}` : ''})
                    </p>
                    <p>{connectionResult.message}</p>
                    <p className="text-muted-foreground">
                      {connectionResult.hint}
                    </p>
                  </div>
                </div>
              )
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
