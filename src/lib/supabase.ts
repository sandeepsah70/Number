import { createClient, type User } from '@supabase/supabase-js'

// Public client-safe Supabase project URL and publishable key (protected by Postgres RLS).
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

// Separate storageKey so logging into /admin never logs out a customer on /
export const adminSupabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storageKey: 'vn-admin-auth-token',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
})

export interface UserProfile {
  id: string
  full_name: string
  email: string
  phone: string
  last_login_at: string
  login_count: number
  created_at: string
  updated_at: string
}

export interface AuthEvent {
  id: string
  user_id: string
  email: string
  full_name: string
  phone: string
  event_type: 'signup' | 'login'
  created_at: string
}

export interface NumberOrder {
  id: string
  user_id: string
  user_name: string
  user_email: string
  user_phone: string
  virtual_number: string
  country: 'IN' | 'US'
  price_display: string
  amount_numeric: number
  payment_method: string
  utr_number: string
  status: 'pending' | 'active' | 'rejected' | 'expired'
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface AssignedNumber {
  id: string
  user_id: string
  phone_number: string
  country: 'IN' | 'US'
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface NumberMessage {
  id: string
  assigned_number_id: string
  user_id: string
  sender_label: string
  message: string
  created_at: string
}

export interface DefaultActiveNumber {
  id: string
  phone_number: string
  country: 'IN' | 'US'
  auto_assign_on_signup: boolean
  created_at: string
}

export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false
  return user.app_metadata?.role === 'admin'
}

export async function recordLoginActivity(user: User): Promise<void> {
  const { data: existing } = await supabase
    .from('profiles')
    .select('full_name, phone, login_count')
    .eq('id', user.id)
    .maybeSingle()

  const fullName =
    existing?.full_name ||
    (typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : '')
  const phone =
    existing?.phone ||
    (typeof user.user_metadata?.phone === 'string'
      ? user.user_metadata.phone
      : '')
  const nextCount = (existing?.login_count ?? 0) + 1

  await supabase.from('profiles').upsert(
    {
      id: user.id,
      full_name: fullName,
      email: user.email ?? '',
      phone,
      last_login_at: new Date().toISOString(),
      login_count: nextCount,
    },
    { onConflict: 'id' }
  )

  await supabase.from('auth_events').insert({
    user_id: user.id,
    email: user.email ?? '',
    full_name: fullName,
    phone,
    event_type: 'login',
  })
}
