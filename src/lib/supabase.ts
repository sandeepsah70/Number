import { createClient } from '@supabase/supabase-js'

// Public client-safe Supabase project URL and publishable key (protected by Postgres RLS).
// Override via .env.local or deployment environment variables if needed.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://huwuvpwzgjwvmetwzkus.supabase.co'

const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_PbAmq4mcH1k_gvJkrxsR-g_YQrCHbmJ'

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export interface UserProfile {
  id: string
  full_name: string
  email: string
  phone: string | null
  created_at: string
  updated_at: string
}
