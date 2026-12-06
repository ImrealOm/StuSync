import type { Session, User, UserAttributes } from '@supabase/supabase-js'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { isSupabaseConfigured, supabaseConfigStatus } from '@/config/env'
import {
  AuthContext,
  type AuthActionResult,
  type AuthContextValue,
  type SignUpWithEmailInput,
} from '@/features/auth/auth-context'
import {
  ensureStudentProfile,
  isProfileCompleted,
  type StudentProfile,
} from '@/features/profile'
import { formatSupabaseError, supabase } from '@/lib/supabase'

function detectRecoveryUrl(): boolean {
  if (typeof window === 'undefined') return false
  const searchParams = new URLSearchParams(window.location.search)
  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash
  const hashParams = new URLSearchParams(hashRaw)
  return (
    searchParams.get('type') === 'recovery' ||
    hashParams.get('type') === 'recovery'
  )
}

function getSafeAuthError(
  error: unknown,
  fallback: string,
): { message: string; emailNotConfirmed: boolean } {
  const raw = formatSupabaseError(error, fallback)
  const lower = raw.toLowerCase()
  const emailNotConfirmed = lower.includes('email not confirmed')

  if (emailNotConfirmed) {
    return {
      message:
        'Your email address has not been confirmed yet. Open the confirmation link sent to your inbox or resend it below.',
      emailNotConfirmed: true,
    }
  }
  if (lower.includes('invalid login credentials')) {
    return {
      message: 'Invalid email or password. Please verify your credentials and try again.',
      emailNotConfirmed: false,
    }
  }
  if (lower.includes('user already registered')) {
    return {
      message: 'An account with this email already exists. Try signing in or resetting your password.',
      emailNotConfirmed: false,
    }
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return {
      message:
        'Too many email or authentication requests in a short window. Please wait a minute before trying again.',
      emailNotConfirmed: false,
    }
  }

  return { message: raw, emailNotConfirmed: false }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [profileLoading, setProfileLoading] = useState<boolean>(false)
  const [isRecoverySession, setIsRecoverySession] = useState<boolean>(
    detectRecoveryUrl,
  )
  const [authError, setAuthError] = useState<string | null>(
    isSupabaseConfigured
      ? null
      : [supabaseConfigStatus.errorMessage, supabaseConfigStatus.hint]
          .filter(Boolean)
          .join(' '),
  )
  const inflightProfileSyncRef = useRef<{
    userId: string
    promise: Promise<StudentProfile | null>
  } | null>(null)

  const syncProfileForUser = useCallback(
    async (activeUser: User | null): Promise<StudentProfile | null> => {
      if (!activeUser || !supabase) {
        inflightProfileSyncRef.current = null
        setProfile(null)
        setProfileLoading(false)
        return null
      }

      const inflight = inflightProfileSyncRef.current
      if (inflight && inflight.userId === activeUser.id) {
        return inflight.promise
      }

      setProfileLoading(true)
      const syncEntry: {
        userId: string
        promise: Promise<StudentProfile | null>
      } = {
        userId: activeUser.id,
        promise: Promise.resolve(null),
      }
      inflightProfileSyncRef.current = syncEntry

      syncEntry.promise = (async () => {
        try {
          const loaded = await ensureStudentProfile(activeUser)
          if (inflightProfileSyncRef.current === syncEntry) {
            setProfile(loaded)
          }
          return loaded
        } catch (err) {
          if (inflightProfileSyncRef.current === syncEntry) {
            setAuthError(
              formatSupabaseError(err, 'Unable to load your student profile.'),
            )
          }
          return null
        } finally {
          if (inflightProfileSyncRef.current === syncEntry) {
            inflightProfileSyncRef.current = null
            setProfileLoading(false)
          }
        }
      })()

      return syncEntry.promise
    },
    [],
  )

  useEffect(() => {
    const client = supabase
    if (!client || !isSupabaseConfigured) {
      return
    }

    let cancelled = false

    const initializeAuth = async () => {
      try {
        const {
          data: { session: currentSession },
          error: sessionError,
        } = await client.auth.getSession()

        if (sessionError) {
          throw sessionError
        }

        if (!currentSession) {
          if (!cancelled) {
            setSession(null)
            setUser(null)
            setProfile(null)
          }
          return
        }

        const {
          data: { user: verifiedUser },
          error: userError,
        } = await client.auth.getUser()

        if (userError || !verifiedUser) {
          await client.auth.signOut({ scope: 'local' })
          if (!cancelled) {
            setSession(null)
            setUser(null)
            setProfile(null)
          }
          return
        }

        if (!cancelled) {
          setSession(currentSession)
          setUser(verifiedUser)
          setAuthError(null)
        }

        await syncProfileForUser(verifiedUser)
      } catch (err) {
        if (!cancelled) {
          setAuthError(
            formatSupabaseError(err, 'Failed to verify authentication session.'),
          )
          setSession(null)
          setUser(null)
          setProfile(null)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void initializeAuth()

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (cancelled) return
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoverySession(true)
      } else if (event === 'SIGNED_OUT') {
        setIsRecoverySession(false)
      }

      // Skip INITIAL_SESSION since initializeAuth() already validates getSession/getUser and syncs profile
      if (event === 'INITIAL_SESSION') {
        return
      }

      setSession(nextSession)
      const nextUser = nextSession?.user ?? null
      setUser(nextUser)
      setAuthError(null)

      // Defer Supabase data calls outside the auth lock callback to prevent Web Locks deadlocks
      setTimeout(() => {
        if (!cancelled) {
          void syncProfileForUser(nextUser)
        }
      }, 0)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [syncProfileForUser])

  const clearRecoverySession = useCallback(() => {
    setIsRecoverySession(false)
  }, [])

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            supabaseConfigStatus.errorMessage ??
            'Supabase environment variables are not configured.',
        }
      }

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (error) {
          const parsed = getSafeAuthError(
            error,
            'Sign in failed. Check your credentials.',
          )
          return {
            ok: false,
            error: parsed.message,
            emailNotConfirmed: parsed.emailNotConfirmed,
          }
        }

        if (!data.session || !data.user) {
          return {
            ok: false,
            error:
              'Sign in did not return an active session. Verify your email confirmation status and try again.',
          }
        }

        setSession(data.session)
        setUser(data.user)
        setAuthError(null)
        const loadedProfile = await syncProfileForUser(data.user)
        return {
          ok: true,
          profileCompleted: isProfileCompleted(loadedProfile),
        }
      } catch (err) {
        const parsed = getSafeAuthError(
          err,
          'Unable to reach authentication server. Check your connection and try again.',
        )
        return {
          ok: false,
          error: parsed.message,
          emailNotConfirmed: parsed.emailNotConfirmed,
        }
      }
    },
    [syncProfileForUser],
  )

  const signUpWithEmail = useCallback(
    async ({
      email,
      password,
      fullName,
    }: SignUpWithEmailInput): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            supabaseConfigStatus.errorMessage ??
            'Supabase environment variables are not configured.',
        }
      }

      const trimmedName = fullName.trim()
      if (trimmedName.length < 2) {
        return {
          ok: false,
          error: 'Please enter your full name (at least 2 characters).',
        }
      }

      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/auth/callback?next=/onboarding`
          : undefined

      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo,
            data: {
              full_name: trimmedName,
            },
          },
        })

        if (error) {
          const parsed = getSafeAuthError(error, 'Account creation failed.')
          return {
            ok: false,
            error: parsed.message,
          }
        }

        // Supabase returns empty identities when email already exists and enumeration protection is on
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          return {
            ok: false,
            error:
              'An account with this email already exists. Try signing in or resetting your password.',
          }
        }

        if (data.session && data.user) {
          setSession(data.session)
          setUser(data.user)
          setAuthError(null)
          await syncProfileForUser(data.user)
          return { ok: true, needsEmailConfirmation: false }
        }

        return { ok: true, needsEmailConfirmation: true }
      } catch (err) {
        const parsed = getSafeAuthError(
          err,
          'Account creation failed due to a network or server error.',
        )
        return {
          ok: false,
          error: parsed.message,
        }
      }
    },
    [syncProfileForUser],
  )

  const resendConfirmationEmail = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            supabaseConfigStatus.errorMessage ??
            'Supabase environment variables are not configured.',
        }
      }

      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/auth/callback?next=/onboarding`
          : undefined

      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
          options: { emailRedirectTo },
        })

        if (error) {
          const parsed = getSafeAuthError(
            error,
            'Failed to resend confirmation email.',
          )
          return {
            ok: false,
            error: parsed.message,
          }
        }

        return { ok: true }
      } catch (err) {
        const parsed = getSafeAuthError(
          err,
          'Failed to resend confirmation email.',
        )
        return {
          ok: false,
          error: parsed.message,
        }
      }
    },
    [],
  )

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            supabaseConfigStatus.errorMessage ??
            'Supabase environment variables are not configured.',
        }
      }

      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/reset-password`
          : undefined

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo,
        })

        if (error) {
          const parsed = getSafeAuthError(
            error,
            'Unable to send password reset email.',
          )
          return {
            ok: false,
            error: parsed.message,
          }
        }

        return { ok: true }
      } catch (err) {
        const parsed = getSafeAuthError(
          err,
          'Unable to send password reset email.',
        )
        return {
          ok: false,
          error: parsed.message,
        }
      }
    },
    [],
  )

  const updatePassword = useCallback(
    async (
      newPassword: string,
      currentPassword?: string,
    ): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            supabaseConfigStatus.errorMessage ??
            'Supabase environment variables are not configured.',
        }
      }

      const attributes: UserAttributes = {
        password: newPassword,
        ...(currentPassword ? { current_password: currentPassword } : {}),
      }

      try {
        const { data, error } = await supabase.auth.updateUser(attributes)

        if (error) {
          const parsed = getSafeAuthError(error, 'Unable to update password.')
          return {
            ok: false,
            error: parsed.message,
          }
        }

        if (data.user) {
          setUser(data.user)
        }
        setIsRecoverySession(false)
        return { ok: true }
      } catch (err) {
        const parsed = getSafeAuthError(err, 'Unable to update password.')
        return {
          ok: false,
          error: parsed.message,
        }
      }
    },
    [],
  )

  const signOut = useCallback(async () => {
    inflightProfileSyncRef.current = null
    if (supabase) {
      try {
        const { error } = await supabase.auth.signOut()
        if (error) {
          await supabase.auth.signOut({ scope: 'local' })
        }
      } catch {
        try {
          await supabase.auth.signOut({ scope: 'local' })
        } catch {
          // Always clear local session state below
        }
      }
    }
    setSession(null)
    setUser(null)
    setProfile(null)
    setProfileLoading(false)
    setIsRecoverySession(false)
    setAuthError(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    await syncProfileForUser(user)
  }, [syncProfileForUser, user])

  const profileCompleted = useMemo(
    () => isProfileCompleted(profile),
    [profile],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      profileCompleted,
      loading,
      profileLoading,
      authError,
      isConfigured: isSupabaseConfigured,
      isRecoverySession,
      clearRecoverySession,
      signInWithEmail,
      signUpWithEmail,
      resendConfirmationEmail,
      requestPasswordReset,
      updatePassword,
      signOut,
      refreshProfile,
      setProfileState: setProfile,
    }),
    [
      authError,
      clearRecoverySession,
      isRecoverySession,
      loading,
      profile,
      profileCompleted,
      profileLoading,
      refreshProfile,
      requestPasswordReset,
      resendConfirmationEmail,
      session,
      signInWithEmail,
      signOut,
      signUpWithEmail,
      updatePassword,
      user,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
