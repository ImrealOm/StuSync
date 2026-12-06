/**
 * Typed client-side environment configuration and validation for StuSync.
 * Only `VITE_*` variables are exposed to the Vite browser bundle.
 * Never expose a Supabase `service_role` or `sb_secret_*` key here.
 */
export type SupabaseKeySource = 'publishable' | 'legacy-anon' | 'none'

export interface AppEnv {
  appName: string
  appTagline: string
  supabaseUrl: string
  supabasePublishableKey: string
  supabaseAnonKey: string
  supabaseKey: string
  supabaseKeySource: SupabaseKeySource
  storageBucket: string
  maxUploadSizeMb: number
}

export interface SupabaseConfigStatus {
  isConfigured: boolean
  isValid: boolean
  keySource: SupabaseKeySource
  errorCode:
    | 'missing_credentials'
    | 'invalid_url'
    | 'forbidden_secret_key'
    | null
  errorMessage: string | null
  hint: string | null
}

function parsePositiveNumber(rawValue: string | undefined, fallback: number): number {
  if (!rawValue) return fallback
  const parsed = Number(rawValue)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const PLACEHOLDER_URLS = new Set(['', 'https://your-project-id.supabase.co'])
const PLACEHOLDER_KEYS = new Set([
  '',
  'sb_publishable_your_key_here',
  'your-supabase-anon-key',
  'your-anon-key',
])

function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol === 'https:') return true
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    )
  } catch {
    return false
  }
}

function decodeJwtRole(token: string): string | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = typeof atob === 'function' ? atob(padded) : null
    if (!json) return null
    const payload = JSON.parse(json) as { role?: unknown }
    return typeof payload.role === 'string' ? payload.role : null
  } catch {
    return null
  }
}

function isSecretOrServiceRoleKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true
  const jwtRole = decodeJwtRole(key)
  return jwtRole === 'service_role'
}

function normalizeEnvValue(raw: string | undefined): string {
  const trimmed = raw?.trim() || ''
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}

const rawSupabaseUrl = normalizeEnvValue(import.meta.env.VITE_SUPABASE_URL).replace(
  /\/+$/,
  '',
)
const rawPublishableKey = normalizeEnvValue(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
const rawAnonKey = normalizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY)

const hasUsablePublishableKey = !PLACEHOLDER_KEYS.has(rawPublishableKey)
const hasUsableAnonKey = !PLACEHOLDER_KEYS.has(rawAnonKey)

const resolvedKeySource: SupabaseKeySource = hasUsablePublishableKey
  ? 'publishable'
  : hasUsableAnonKey
    ? 'legacy-anon'
    : 'none'

const resolvedSupabaseKey = hasUsablePublishableKey
  ? rawPublishableKey
  : hasUsableAnonKey
    ? rawAnonKey
    : ''

export const env: AppEnv = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || 'StuSync',
  appTagline: import.meta.env.VITE_APP_TAGLINE?.trim() || 'By Students, For Students.',
  supabaseUrl: rawSupabaseUrl,
  supabasePublishableKey: rawPublishableKey,
  supabaseAnonKey: rawAnonKey,
  supabaseKey: resolvedSupabaseKey,
  supabaseKeySource: resolvedKeySource,
  storageBucket: import.meta.env.VITE_SUPABASE_STORAGE_BUCKET?.trim() || 'study-materials',
  maxUploadSizeMb: parsePositiveNumber(import.meta.env.VITE_MAX_UPLOAD_SIZE_MB, 25),
}

function evaluateSupabaseConfig(): SupabaseConfigStatus {
  const hasUrl = !PLACEHOLDER_URLS.has(env.supabaseUrl)
  const hasKey = env.supabaseKeySource !== 'none'

  if (!hasUrl || !hasKey) {
    return {
      isConfigured: false,
      isValid: false,
      keySource: env.supabaseKeySource,
      errorCode: 'missing_credentials',
      errorMessage:
        'Supabase environment variables are not configured yet.',
      hint: 'For local dev, set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in .env.local. On Vercel, add them for Production (or connect Supabase) and trigger a Redeploy.',
    }
  }

  if (!isValidHttpUrl(env.supabaseUrl)) {
    return {
      isConfigured: true,
      isValid: false,
      keySource: env.supabaseKeySource,
      errorCode: 'invalid_url',
      errorMessage: `Invalid VITE_SUPABASE_URL: "${env.supabaseUrl}".`,
      hint: 'Use your Supabase project HTTPS URL (for example, https://abcdefghijkl.supabase.co).',
    }
  }

  if (isSecretOrServiceRoleKey(env.supabaseKey)) {
    return {
      isConfigured: true,
      isValid: false,
      keySource: env.supabaseKeySource,
      errorCode: 'forbidden_secret_key',
      errorMessage:
        'Security guard blocked initialization: a Supabase secret or service_role key was placed in a frontend VITE_* variable.',
      hint: 'Replace it with your public Publishable key (VITE_SUPABASE_PUBLISHABLE_KEY) or legacy anon key (VITE_SUPABASE_ANON_KEY).',
    }
  }

  return {
    isConfigured: true,
    isValid: true,
    keySource: env.supabaseKeySource,
    errorCode: null,
    errorMessage: null,
    hint: null,
  }
}

export const supabaseConfigStatus: SupabaseConfigStatus = evaluateSupabaseConfig()

/**
 * True only when real, validated non-secret Supabase frontend credentials are supplied.
 */
export const isSupabaseConfigured: boolean = supabaseConfigStatus.isValid
