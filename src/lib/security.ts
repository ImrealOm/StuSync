import { env } from '@/config/env'

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'qwertyuiop',
  'stusync123',
  'student123',
  'admin123',
  'welcome1',
  'letmein1',
  'abc12345',
  'iloveyou1',
  'changeme1',
])

/**
 * Validates internal SPA redirect targets to prevent open redirects or protocol injection.
 */
export function sanitizeInternalRoutePath(
  candidate: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!candidate) return fallback
  const trimmed = candidate.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback
  }
  if (/[\r\n\0\\]/.test(trimmed) || trimmed.includes('://')) {
    return fallback
  }
  return trimmed
}

/**
 * Verifies a storage URL strictly uses HTTPS and belongs to this project's Supabase Storage origin.
 */
export function isTrustedSupabaseStorageUrl(
  candidate: string | null | undefined,
): boolean {
  if (!candidate || !env.supabaseUrl) return false
  try {
    const parsed = new URL(candidate)
    const configured = new URL(env.supabaseUrl)
    return (
      parsed.protocol === 'https:' &&
      parsed.origin === configured.origin &&
      parsed.pathname.startsWith('/storage/v1/object/')
    )
  } catch {
    return false
  }
}

/**
 * Enforces practical password complexity without blocking standard password manager output.
 */
export function validateStrongPassword(password: string): string | undefined {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.'
  }
  if (password.length > 128) {
    return 'Password must not exceed 128 characters.'
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Include at least one letter and one number for account security.'
  }
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    return 'This password is too common. Choose a more unique password.'
  }
  return undefined
}

function startsWithBytes(bytes: Uint8Array, prefix: readonly number[]): boolean {
  if (bytes.length < prefix.length) return false
  for (let i = 0; i < prefix.length; i += 1) {
    if (bytes[i] !== prefix[i]) return false
  }
  return true
}

/**
 * Checks leading file magic bytes against the expected MIME type so spoofed file extensions fail pre-upload.
 */
export async function verifyFileMagicBytes(
  file: File,
  expectedMimeType: string,
): Promise<boolean> {
  try {
    const buffer = await file.slice(0, 16).arrayBuffer()
    const bytes = new Uint8Array(buffer)

    switch (expectedMimeType) {
      case 'application/pdf':
        // "%PDF-"
        return startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])
      case 'image/png':
        // "\x89PNG\r\n\x1a\n"
        return startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      case 'image/jpeg':
        // JPEG SOI marker FF D8 FF
        return startsWithBytes(bytes, [0xff, 0xd8, 0xff])
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
        // OOXML ZIP container: PK\x03\x04 (standard) or PK\x05\x06 (empty archive)
        return (
          startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
          startsWithBytes(bytes, [0x50, 0x4b, 0x05, 0x06])
        )
      default:
        return false
    }
  } catch {
    return false
  }
}
