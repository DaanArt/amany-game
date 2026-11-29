import { createClient } from '@supabase/supabase-js'

// The URL and publishable key are public by design; the tables are closed to
// anyone who is not signed in (see supabase/migrations).
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
