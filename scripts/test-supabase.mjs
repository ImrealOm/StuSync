import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const PLACEHOLDER_URLS = new Set(['', 'https://your-project-id.supabase.co'])
const PLACEHOLDER_KEYS = new Set([
  '',
  'sb_publishable_your_key_here',
  'your-supabase-anon-key',
  'your-anon-key',
])

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {}
  const content = fs.readFileSync(filePath, 'utf8')
  const parsed = {}

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIndex = line.indexOf('=')
    if (eqIndex <= 0) continue

    const key = line.slice(0, eqIndex).trim()
    let value = line.slice(eqIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    parsed[key] = value
  }
  return parsed
}

function decodeJwtRole(token) {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = Buffer.from(padded, 'base64').toString('utf8')
    const payload = JSON.parse(json)
    return typeof payload.role === 'string' ? payload.role : null
  } catch {
    return null
  }
}

function isSecretOrServiceRoleKey(key) {
  if (key.startsWith('sb_secret_')) return true
  return decodeJwtRole(key) === 'service_role'
}

async function main() {
  const rootDir = process.cwd()
  const envVars = {
    ...loadEnvFile(path.join(rootDir, '.env')),
    ...loadEnvFile(path.join(rootDir, '.env.local')),
    ...process.env,
  }

  const supabaseUrl = (envVars.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '')
  const publishableKey = (envVars.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()
  const legacyAnonKey = (envVars.VITE_SUPABASE_ANON_KEY || '').trim()

  const activeKey = !PLACEHOLDER_KEYS.has(publishableKey)
    ? publishableKey
    : !PLACEHOLDER_KEYS.has(legacyAnonKey)
      ? legacyAnonKey
      : ''
  const keySource = !PLACEHOLDER_KEYS.has(publishableKey)
    ? 'VITE_SUPABASE_PUBLISHABLE_KEY'
    : !PLACEHOLDER_KEYS.has(legacyAnonKey)
      ? 'VITE_SUPABASE_ANON_KEY (legacy)'
      : 'none'

  if (PLACEHOLDER_URLS.has(supabaseUrl) || !activeKey) {
    console.error('Supabase connection test skipped/failed: credentials not configured.')
    console.error(
      'Next steps:\n' +
        '  1. Copy .env.example to .env.local\n' +
        '  2. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or legacy VITE_SUPABASE_ANON_KEY)\n' +
        '  3. Apply migrations in supabase/migrations/ and run supabase/seed.sql\n' +
        '  4. Re-run: npm run test:supabase',
    )
    process.exitCode = 1
    return
  }

  if (isSecretOrServiceRoleKey(activeKey)) {
    console.error(
      'Security Error: Detected a secret/service_role key in frontend VITE_* variables. Aborting.',
    )
    process.exitCode = 1
    return
  }

  const supabase = createClient(supabaseUrl, activeKey, {
    db: { schema: 'public', timeout: 10000 },
  })

  const startedAt = performance.now()
  try {
    const { data, count, error } = await supabase
      .from('colleges')
      .select('id, name, short_code', { count: 'exact' })
      .limit(1)

    if (error) {
      console.error(
        `Supabase query failed (${error.code || 'ERROR'}): ${error.message || 'Unknown error'}`,
      )
      if (error.hint) {
        console.error(`Hint: ${error.hint}`)
      }
      if (error.code === 'PGRST205' || error.code === '42P01') {
        console.error(
          'Hint: Run the SQL migrations in supabase/migrations/ in your Supabase SQL Editor first.',
        )
      }
      process.exitCode = 1
      return
    }

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt))
    const sampleCollege = data?.[0] ? `${data[0].name} (${data[0].short_code})` : 'none'
    console.log(
      `Supabase connection verified via ${keySource} in ${latencyMs}ms (public.colleges count: ${count ?? 0}, sample: ${sampleCollege}).`,
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`Supabase network/client error: ${message}`)
    process.exitCode = 1
  }
}

await main()
