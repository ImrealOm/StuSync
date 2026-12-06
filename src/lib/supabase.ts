import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  env,
  isSupabaseConfigured,
  supabaseConfigStatus,
  type SupabaseKeySource,
} from '@/config/env'
import type { Database } from '@/types/database'

export type TypedSupabaseClient = SupabaseClient<Database>

export type SupabaseFailureStage =
  | 'not_configured'
  | 'invalid_config'
  | 'security_blocked'
  | 'schema_missing'
  | 'auth_rejected'
  | 'network_error'
  | 'database_error'

export interface SupabaseConnectionSuccess {
  ok: true
  latencyMs: number
  keySource: SupabaseKeySource
  collegesCount: number
}

export interface SupabaseConnectionFailure {
  ok: false
  stage: SupabaseFailureStage
  message: string
  hint: string
  code?: string
}

export type SupabaseConnectionResult =
  | SupabaseConnectionSuccess
  | SupabaseConnectionFailure

/**
 * Reusable official Supabase JavaScript client typed against StuSync's PostgreSQL schema.
 * Remains `null` until valid non-secret frontend credentials are configured.
 */
export const supabase: TypedSupabaseClient | null = isSupabaseConfigured
  ? createClient<Database>(env.supabaseUrl, env.supabaseKey, {
      db: {
        schema: 'public',
        timeout: 10000,
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Automatically consumes OAuth redirect fragments/codes and clears URL parameters
        // while keeping cross-device email confirmation links working cleanly.
        detectSessionInUrl: true,
      },
    })
  : null

/**
 * Returns the active Supabase client or throws an explicit configuration error.
 */
export function getSupabaseClient(): TypedSupabaseClient {
  if (!supabase) {
    throw new Error(
      [supabaseConfigStatus.errorMessage, supabaseConfigStatus.hint]
        .filter(Boolean)
        .join(' '),
    )
  }
  return supabase
}

interface ErrorLike {
  message?: unknown
  code?: unknown
  details?: unknown
  hint?: unknown
  status?: unknown
}

export function classifySupabaseError(error: unknown): SupabaseConnectionFailure {
  const err = (typeof error === 'object' && error !== null ? error : {}) as ErrorLike
  const message =
    typeof err.message === 'string' && err.message.trim()
      ? err.message
      : error instanceof Error
        ? error.message
        : 'Unknown Supabase connection error.'
  const code = typeof err.code === 'string' ? err.code : undefined
  const status = typeof err.status === 'number' ? err.status : undefined
  const lower = message.toLowerCase()

  if (
    code === 'PGRST205' ||
    code === '42P01' ||
    lower.includes('could not find the table') ||
    lower.includes('relation "public.colleges" does not exist')
  ) {
    return {
      ok: false,
      stage: 'schema_missing',
      code,
      message,
      hint: 'Database connected, but StuSync tables were not found. Run supabase/migrations/001_initial_schema.sql in your Supabase SQL Editor.',
    }
  }

  if (
    status === 401 ||
    status === 403 ||
    code === '42501' ||
    lower.includes('invalid api key') ||
    lower.includes('no api key') ||
    lower.includes('jwt') ||
    lower.includes('permission denied')
  ) {
    return {
      ok: false,
      stage: 'auth_rejected',
      code,
      message,
      hint: 'Verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or legacy VITE_SUPABASE_ANON_KEY), and confirm database grants and RLS policies from supabase/migrations/ are applied.',
    }
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('fetch failed') ||
    lower.includes('networkerror') ||
    lower.includes('enotfound') ||
    lower.includes('abort') ||
    lower.includes('timeout')
  ) {
    return {
      ok: false,
      stage: 'network_error',
      code,
      message,
      hint: 'Unable to reach your Supabase project URL. Check internet connectivity, project status (paused free-tier projects wake slowly), and VITE_SUPABASE_URL.',
    }
  }

  return {
    ok: false,
    stage: 'database_error',
    code,
    message,
    hint:
      typeof err.hint === 'string' && err.hint.trim()
        ? err.hint
        : 'Check Supabase Dashboard logs and API settings.',
  }
}

/**
 * Executes a real, read-only database probe against `public.colleges`.
 * Never simulates success when unconfigured or unreachable.
 */
export async function testSupabaseConnection(): Promise<SupabaseConnectionResult> {
  if (!supabaseConfigStatus.isValid || !supabase) {
    const stage: SupabaseFailureStage =
      supabaseConfigStatus.errorCode === 'forbidden_secret_key'
        ? 'security_blocked'
        : supabaseConfigStatus.errorCode === 'invalid_url'
          ? 'invalid_config'
          : 'not_configured'

    return {
      ok: false,
      stage,
      code: supabaseConfigStatus.errorCode ?? undefined,
      message:
        supabaseConfigStatus.errorMessage ?? 'Supabase client is not configured.',
      hint:
        supabaseConfigStatus.hint ??
        'Copy .env.example to .env.local and provide your Supabase project URL and publishable key.',
    }
  }

  const startedAt =
    typeof performance !== 'undefined' ? performance.now() : Date.now()

  try {
    const { count, error } = await supabase
      .from('colleges')
      .select('id', { count: 'exact' })
      .limit(1)

    if (error) {
      return classifySupabaseError(error)
    }

    const finishedAt =
      typeof performance !== 'undefined' ? performance.now() : Date.now()

    return {
      ok: true,
      latencyMs: Math.max(1, Math.round(finishedAt - startedAt)),
      keySource: env.supabaseKeySource,
      collegesCount: count ?? 0,
    }
  } catch (err) {
    return classifySupabaseError(err)
  }
}

/**
 * Formats Supabase Auth, PostgREST, or Storage errors into a user-readable message.
 */
export function formatSupabaseError(
  error: unknown,
  fallback = 'Unexpected Supabase error. Please try again.',
): string {
  if (typeof error === 'object' && error !== null) {
    const err = error as ErrorLike
    if (typeof err.message === 'string' && err.message.trim()) {
      return err.message.trim()
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim()
  }
  return fallback
}
