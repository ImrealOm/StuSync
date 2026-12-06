import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/components/layout'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { env, supabaseConfigStatus } from '@/config/env'
import { useAuth } from '@/features/auth'
import { DashboardPageHeader } from '@/features/dashboard/DashboardPageHeader'
import {
  testSupabaseConnection,
  type SupabaseConnectionResult,
} from '@/lib/supabase'

export function DashboardSettingsPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [testing, setTesting] = useState(false)
  const [connectionResult, setConnectionResult] =
    useState<SupabaseConnectionResult | null>(null)

  const handleRunConnectionTest = async () => {
    setTesting(true)
    const result = await testSupabaseConnection()
    setConnectionResult(result)
    setTesting(false)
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
        description="Manage appearance, active Supabase session, and test live backend connectivity."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="size-4 text-brand-accent-text" aria-hidden="true" />
              <CardTitle as="h2">Appearance</CardTitle>
            </div>
            <CardDescription>
              Switch between Obsidian Dark Mode (default), Light Mode, or OS System preference.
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
                <ShieldCheck className="size-4 text-brand-accent-text" aria-hidden="true" />
                <CardTitle as="h2">Student Session</CardTitle>
              </span>
              <Badge variant="accent">Authenticated</Badge>
            </div>
            <CardDescription>
              Signed in as <span className="font-mono text-foreground">{user?.email}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => void handleSignOut()}>
              <LogOut className="size-4" aria-hidden="true" />
              <span>Sign Out</span>
            </Button>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <Database className="size-4 text-brand-accent-text" aria-hidden="true" />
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
              Runs a real read-only query against <code>public.colleges</code> without
              simulating connectivity.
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
                <dt className="font-medium text-muted-foreground">Client Key Mode</dt>
                <dd className="mt-1 truncate text-foreground">{keySourceLabel}</dd>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <dt className="font-medium text-muted-foreground">Storage Bucket</dt>
                <dd className="mt-1 font-mono text-foreground">{env.storageBucket}</dd>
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
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      Connected to Supabase PostgreSQL ({connectionResult.latencyMs} ms)
                    </p>
                    <p className="mt-1">
                      Read query against <code>public.colleges</code> succeeded (
                      {connectionResult.collegesCount}{' '}
                      {connectionResult.collegesCount === 1 ? 'row' : 'rows'} visible, key
                      mode: {connectionResult.keySource}).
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
                    <p className="text-muted-foreground">{connectionResult.hint}</p>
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
