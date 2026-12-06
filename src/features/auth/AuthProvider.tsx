import type { Session, User } from '@supabase/supabase-js'
import {
  useCallback,
  useEffect,
  useMemo,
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
import { ensureStudentProfile, type StudentProfile } from '@/features/profile'
import { formatSupabaseError, supabase } from '@/lib/supabase'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [profileLoading, setProfileLoading] = useState<boolean>(false)
  const [authError, setAuthError] = useState<string | null>(
    isSupabaseConfigured
      ? null
      : [supabaseConfigStatus.errorMessage, supabaseConfigStatus.hint]
          .filter(Boolean)
          .join(' '),
  )

  const syncProfileForUser = useCallback(async (activeUser: User | null) => {
    if (!activeUser || !supabase) {
      setProfile(null)
      setProfileLoading(false)
      return
    }

    setProfileLoading(true)
    try {
      const loaded = await ensureStudentProfile(activeUser)
      setProfile(loaded)
    } catch (err) {
      setAuthError(formatSupabaseError(err, 'Unable to load your student profile.'))
    } finally {
      setProfileLoading(false)
    }
  }, [])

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
          setAuthError(formatSupabaseError(err, 'Failed to verify authentication session.'))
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
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return
      setSession(nextSession)
      const nextUser = nextSession?.user ?? null
      setUser(nextUser)
      setAuthError(null)
      void syncProfileForUser(nextUser)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [syncProfileForUser])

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

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        return {
          ok: false,
          error: formatSupabaseError(error, 'Sign in failed. Check your credentials.'),
        }
      }

      setSession(data.session)
      setUser(data.user)
      setAuthError(null)
      return { ok: true }
    },
    [],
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
        return { ok: false, error: 'Please enter your full name (at least 2 characters).' }
      }

      const emailRedirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined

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
        return {
          ok: false,
          error: formatSupabaseError(error, 'Account creation failed.'),
        }
      }

      if (data.session && data.user) {
        setSession(data.session)
        setUser(data.user)
        setAuthError(null)
        return { ok: true, needsEmailConfirmation: false }
      }

      return { ok: true, needsEmailConfirmation: true }
    },
    [],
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
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo },
      })

      if (error) {
        return {
          ok: false,
          error: formatSupabaseError(error, 'Failed to resend confirmation email.'),
        }
      }

      return { ok: true }
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      setAuthError(formatSupabaseError(error, 'Failed to sign out cleanly.'))
      return
    }
    setSession(null)
    setUser(null)
    setProfile(null)
    setAuthError(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    await syncProfileForUser(user)
  }, [syncProfileForUser, user])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      loading,
      profileLoading,
      authError,
      isConfigured: isSupabaseConfigured,
      signInWithEmail,
      signUpWithEmail,
      resendConfirmationEmail,
      signOut,
      refreshProfile,
      setProfileState: setProfile,
    }),
    [
      authError,
      loading,
      profile,
      profileLoading,
      refreshProfile,
      resendConfirmationEmail,
      session,
      signInWithEmail,
      signOut,
      signUpWithEmail,
      user,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
