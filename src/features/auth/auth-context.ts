import type { Session, User } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { StudentProfile } from '@/features/profile'

export interface AuthActionResult {
  ok: boolean
  error?: string
  needsEmailConfirmation?: boolean
  emailNotConfirmed?: boolean
  requiresManualSetup?: boolean
}

export interface SignUpWithEmailInput {
  email: string
  password: string
  fullName: string
}

export interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: StudentProfile | null
  profileCompleted: boolean
  loading: boolean
  profileLoading: boolean
  authError: string | null
  isConfigured: boolean
  isRecoverySession: boolean
  clearRecoverySession: () => void
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>
  signUpWithEmail: (input: SignUpWithEmailInput) => Promise<AuthActionResult>
  signInWithGoogle: (nextPath?: string) => Promise<AuthActionResult>
  resendConfirmationEmail: (email: string) => Promise<AuthActionResult>
  requestPasswordReset: (email: string) => Promise<AuthActionResult>
  updatePassword: (
    newPassword: string,
    currentPassword?: string,
  ) => Promise<AuthActionResult>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  setProfileState: (profile: StudentProfile | null) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }
  return ctx
}
