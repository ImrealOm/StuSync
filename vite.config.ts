import { Buffer } from 'node:buffer'
import path from 'node:path'
import process from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const COMMON_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Cross-Origin-Resource-Policy': 'same-origin',
}

const PREVIEW_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self'",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-src 'self' https://*.supabase.co blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const PLACEHOLDER_URLS = new Set(['', 'https://your-project-id.supabase.co'])
const PLACEHOLDER_KEYS = new Set([
  '',
  'sb_publishable_your_key_here',
  'your-supabase-anon-key',
  'your-anon-key',
])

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

function isValidPublicSupabaseUrl(rawUrl: string): boolean {
  if (PLACEHOLDER_URLS.has(rawUrl)) return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.username || parsed.password) return false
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
    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8'),
    ) as { role?: unknown }
    return typeof payload.role === 'string' ? payload.role : null
  } catch {
    return null
  }
}

function isSecretOrServiceRoleKey(key: string): boolean {
  if (key.startsWith('sb_secret_') || /^postgres(ql)?:\/\//i.test(key)) {
    return true
  }
  return decodeJwtRole(key) === 'service_role'
}

function pickAllowedEnvValue(
  envMap: Record<string, string | undefined>,
  keys: readonly string[],
  isAllowed: (value: string) => boolean,
): string {
  for (const key of keys) {
    const value = normalizeEnvValue(envMap[key])
    if (value && isAllowed(value)) {
      return value
    }
  }
  return ''
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, import.meta.dirname, '')
  const mergedEnv: Record<string, string | undefined> = {
    ...fileEnv,
    ...process.env,
  }

  // Prefer explicit VITE_* variables, and fall back strictly to public-only
  // Vercel/Supabase integration keys without ever bundling secret or Postgres vars.
  const rawDirectUrl = mergedEnv.VITE_SUPABASE_URL ?? ''
  const directUrl = normalizeEnvValue(rawDirectUrl).replace(/\/+$/, '')
  const resolvedUrl = !PLACEHOLDER_URLS.has(directUrl)
    ? directUrl
    : pickAllowedEnvValue(
        mergedEnv,
        ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL'],
        (value) => isValidPublicSupabaseUrl(value.replace(/\/+$/, '')),
      ).replace(/\/+$/, '')

  const rawDirectPublishableKey = mergedEnv.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
  const directPublishableKey = normalizeEnvValue(rawDirectPublishableKey)
  const rawDirectAnonKey = mergedEnv.VITE_SUPABASE_ANON_KEY ?? ''
  const directAnonKey = normalizeEnvValue(rawDirectAnonKey)

  const isAllowedFallbackKey = (value: string) =>
    !PLACEHOLDER_KEYS.has(value) && !isSecretOrServiceRoleKey(value)

  const fallbackPublishableKey = pickAllowedEnvValue(
    mergedEnv,
    [
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY',
      'SUPABASE_PUBLISHABLE_KEY',
    ],
    isAllowedFallbackKey,
  )

  const fallbackAnonKey = pickAllowedEnvValue(
    mergedEnv,
    ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY'],
    isAllowedFallbackKey,
  )

  const resolvedPublishableKey = !PLACEHOLDER_KEYS.has(directPublishableKey)
    ? directPublishableKey
    : fallbackPublishableKey ||
      (fallbackAnonKey.startsWith('sb_publishable_') ? fallbackAnonKey : '')

  const resolvedAnonKey = !PLACEHOLDER_KEYS.has(directAnonKey)
    ? directAnonKey
    : fallbackAnonKey && !fallbackAnonKey.startsWith('sb_publishable_')
      ? fallbackAnonKey
      : ''

  const define: Record<string, string> = {}
  if (resolvedUrl && resolvedUrl !== rawDirectUrl) {
    define['import.meta.env.VITE_SUPABASE_URL'] = JSON.stringify(resolvedUrl)
  }
  if (resolvedPublishableKey && resolvedPublishableKey !== rawDirectPublishableKey) {
    define['import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY'] = JSON.stringify(
      resolvedPublishableKey,
    )
  }
  if (resolvedAnonKey && resolvedAnonKey !== rawDirectAnonKey) {
    define['import.meta.env.VITE_SUPABASE_ANON_KEY'] = JSON.stringify(resolvedAnonKey)
  }

  return {
    plugins: [react(), tailwindcss()],
    define,
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      headers: COMMON_SECURITY_HEADERS,
    },
    preview: {
      headers: {
        ...COMMON_SECURITY_HEADERS,
        'Content-Security-Policy': PREVIEW_CSP,
      },
    },
  }
})
