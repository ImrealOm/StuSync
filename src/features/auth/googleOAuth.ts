import type { UserIdentity } from '@supabase/supabase-js'
import { env } from '@/config/env'
import { formatSupabaseError, supabase } from '@/lib/supabase'

const OAUTH_NEXT_PATH_STORAGE_KEY = 'stusync:oauth-next-path'

export interface GoogleProviderStatus {
  enabled: boolean | null
  checked: boolean
  callbackUrl: string
  message: string | null
}

export interface GoogleOAuthActionResult {
  ok: boolean
  error?: string
  requiresManualSetup?: boolean
}

export function getSupabaseOAuthCallbackUrl(): string {
  const base = env.supabaseUrl.trim().replace(/\/+$/, '')
  return base ? `${base}/auth/v1/callback` : ''
}

export function sanitizeInternalNextPath(candidate: string | null | undefined): string | null {
  if (!candidate) return null
  const trimmed = candidate.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return null
  }
  if (trimmed === '/auth/callback' || trimmed.startsWith('/auth/callback?')) {
    return null
  }
  return trimmed
}

export function savePostOAuthNextPath(nextPath?: string | null): void {
  if (typeof window === 'undefined') return
  const safePath = sanitizeInternalNextPath(nextPath)
  try {
    if (safePath) {
      window.sessionStorage.setItem(OAUTH_NEXT_PATH_STORAGE_KEY, safePath)
    } else {
      window.sessionStorage.removeItem(OAUTH_NEXT_PATH_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota / private-mode restrictions; fallback stays /dashboard
  }
}

export function peekPostOAuthNextPath(): string | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  const queryNext = sanitizeInternalNextPath(params.get('next'))
  try {
    const storedNext = sanitizeInternalNextPath(
      window.sessionStorage.getItem(OAUTH_NEXT_PATH_STORAGE_KEY),
    )
    return queryNext ?? storedNext
  } catch {
    return queryNext
  }
}

export function consumePostOAuthNextPath(): string | null {
  const next = peekPostOAuthNextPath()
  clearPostOAuthNextPath()
  return next
}

export function clearPostOAuthNextPath(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(OAUTH_NEXT_PATH_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export async function fetchGoogleProviderStatus(): Promise<GoogleProviderStatus> {
  const callbackUrl = getSupabaseOAuthCallbackUrl()
  if (!env.supabaseUrl || !env.supabaseKey) {
    return {
      enabled: false,
      checked: false,
      callbackUrl,
      message: 'Supabase environment variables are not configured.',
    }
  }

  try {
    const response = await fetch(`${env.supabaseUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
      headers: { apikey: env.supabaseKey },
    })
    if (!response.ok) {
      return {
        enabled: null,
        checked: false,
        callbackUrl,
        message: null,
      }
    }

    const payload = (await response.json()) as {
      external?: { google?: boolean }
    }

    if (payload.external && payload.external.google !== true) {
      return {
        enabled: false,
        checked: true,
        callbackUrl,
        message: callbackUrl
          ? `Google OAuth is disabled in Supabase Auth. Add your Google Cloud Web OAuth Client ID and Secret in Supabase Dashboard -> Authentication -> Sign In / Providers -> Google, using Authorized Redirect URI ${callbackUrl}.`
          : 'Google OAuth is disabled in Supabase Auth.',
      }
    }

    return {
      enabled: payload.external?.google === true ? true : null,
      checked: true,
      callbackUrl,
      message: null,
    }
  } catch {
    return {
      enabled: null,
      checked: false,
      callbackUrl,
      message: null,
    }
  }
}

export async function startGoogleOAuthSignIn(
  nextPath = '/dashboard',
): Promise<GoogleOAuthActionResult> {
  if (!supabase) {
    return { ok: false, error: 'Supabase Auth client is not initialized.' }
  }

  const status = await fetchGoogleProviderStatus()
  if (status.enabled === false) {
    return {
      ok: false,
      requiresManualSetup: true,
      error:
        status.message ??
        'Google OAuth is currently disabled on this Supabase project.',
    }
  }

  savePostOAuthNextPath(nextPath)

  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth/callback`
      : undefined

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      scopes: 'email profile',
      queryParams: {
        prompt: 'select_account',
      },
    },
  })

  if (error) {
    clearPostOAuthNextPath()
    return {
      ok: false,
      error: formatSupabaseError(error, 'Could not start Google sign-in.'),
    }
  }

  return { ok: true }
}

export async function startGoogleAccountLink(
  nextPath = '/dashboard/settings',
): Promise<GoogleOAuthActionResult> {
  if (!supabase) {
    return { ok: false, error: 'Supabase Auth client is not initialized.' }
  }

  const status = await fetchGoogleProviderStatus()
  if (status.enabled === false) {
    return {
      ok: false,
      requiresManualSetup: true,
      error:
        status.message ??
        'Google OAuth is currently disabled on this Supabase project.',
    }
  }

  savePostOAuthNextPath(nextPath)

  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth/callback`
      : undefined

  const { error } = await supabase.auth.linkIdentity({
    provider: 'google',
    options: {
      redirectTo,
      scopes: 'email profile',
      queryParams: {
        prompt: 'select_account',
      },
    },
  })

  if (error) {
    clearPostOAuthNextPath()
    return {
      ok: false,
      error: formatSupabaseError(
        error,
        'Could not link your Google account. Check that Manual Linking is enabled if required.',
      ),
    }
  }

  return { ok: true }
}

export async function listStudentIdentities(): Promise<{
  identities: UserIdentity[]
  error: string | null
}> {
  if (!supabase) {
    return { identities: [], error: 'Supabase Auth client is not initialized.' }
  }

  const { data, error } = await supabase.auth.getUserIdentities()
  if (error) {
    return {
      identities: [],
      error: formatSupabaseError(error, 'Could not load linked sign-in providers.'),
    }
  }

  return {
    identities: data?.identities ?? [],
    error: null,
  }
}

export async function unlinkStudentIdentity(
  identity: UserIdentity,
): Promise<GoogleOAuthActionResult> {
  if (!supabase) {
    return { ok: false, error: 'Supabase Auth client is not initialized.' }
  }

  const { error } = await supabase.auth.unlinkIdentity(identity)
  if (error) {
    return {
      ok: false,
      error: formatSupabaseError(
        error,
        'Could not disconnect this login method. Ensure at least one other sign-in method remains.',
      ),
    }
  }

  return { ok: true }
}

export function mapCallbackAuthError(
  errorCode: string | null,
  rawDescription: string | null,
): string | null {
  if (errorCode === 'otp_expired') {
    return 'This verification link has expired or was already used (for example, if opened on another device). If you already verified your email, try logging in directly with your email and password.'
  }

  if (errorCode === 'access_denied' || rawDescription === 'access_denied') {
    return 'Google sign-in was cancelled before completion. You can try again or use your email and password.'
  }

  if (errorCode === 'identity_already_exists') {
    return 'This Google account is already linked to another student profile.'
  }

  if (errorCode === 'provider_email_needs_verification') {
    return 'Google did not report a verified email for this account. Please verify your email or register with email and password.'
  }

  if (!rawDescription) return null

  const normalized = rawDescription.toLowerCase()
  if (normalized.includes('redirect_uri_mismatch')) {
    const callbackUrl = getSupabaseOAuthCallbackUrl()
    return callbackUrl
      ? `Google OAuth reported redirect_uri_mismatch. Add ${callbackUrl} to Authorized redirect URIs in Google Cloud Console.`
      : 'Google OAuth reported redirect_uri_mismatch. Check Authorized redirect URIs in Google Cloud Console.'
  }

  if (normalized.includes('unsupported provider') || normalized.includes('provider is not enabled')) {
    const callbackUrl = getSupabaseOAuthCallbackUrl()
    return callbackUrl
      ? `Google provider is not enabled yet in Supabase Auth. Configure your free Google Cloud OAuth Client ID and Secret in Supabase Dashboard with callback URI ${callbackUrl}.`
      : 'Google provider is not enabled yet in Supabase Auth.'
  }

  return rawDescription
}
