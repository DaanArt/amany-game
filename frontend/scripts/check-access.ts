// Access smoke test against the LIVE Supabase project, as a stranger.
// Strangers must read nothing, open no chests and not be able to sign up.
// Run: npm run check-access
import { createClient } from '@supabase/supabase-js'

process.loadEnvFile('.env')
const url = process.env.VITE_SUPABASE_URL!
const key = process.env.VITE_SUPABASE_ANON_KEY!

let failed = 0
function report(ok: boolean, name: string, detail = '') {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}

const anon = createClient(url, key, { auth: { persistSession: false } })

for (const table of ['level_progress', 'figures_owned', 'wallet', 'processed_requests']) {
  const { data, error } = await anon.from(table).select('*').limit(5)
  report(!!error || (data ?? []).length === 0, `stranger cannot read ${table}`, error ? 'refused' : `${data?.length ?? 0} rows`)
}

{
  const { error } = await anon.rpc('open_chest', { p_request_id: 'check-access', p_figure_id: 'pip', p_duplicate_coins: 1 })
  report(!!error, 'stranger cannot open a chest')
}

{
  // Read the auth settings instead of attempting a sign-up (no side effects).
  const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
  const settings = (await res.json()) as { disable_signup?: boolean }
  report(settings.disable_signup === true, 'strangers cannot sign up', `disable_signup=${settings.disable_signup}`)
}

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed')
process.exit(failed ? 1 : 0)
