import { useEffect, useState, type FormEvent } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  Mail,
  Phone,
  Save,
  User,
} from 'lucide-react'
import { supabase, type UserProfile } from '../lib/supabase'

interface DashboardProps {
  user: SupabaseUser
}

export function Dashboard({ user }: DashboardProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [status, setStatus] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      setLoadingProfile(true)
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, created_at, updated_at')
        .eq('id', user.id)
        .maybeSingle()

      if (!active) return

      if (error) {
        setStatus({ type: 'error', message: error.message })
      } else if (data) {
        setProfile(data)
        setFullName(data.full_name ?? '')
        setPhone(data.phone ?? '')
      } else {
        // Fallback if profile row does not exist yet
        const metaName =
          typeof user.user_metadata?.full_name === 'string'
            ? user.user_metadata.full_name
            : ''
        const metaPhone =
          typeof user.user_metadata?.phone === 'string'
            ? user.user_metadata.phone
            : ''
        setFullName(metaName)
        setPhone(metaPhone)
      }

      setLoadingProfile(false)
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [user])

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus(null)
    setSaving(true)

    try {
      const payload = {
        id: user.id,
        full_name: fullName.trim(),
        email: user.email ?? '',
        phone: phone.trim() || null,
      }

      const { data, error } = await supabase
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select('id, full_name, email, phone, created_at, updated_at')
        .single()

      if (error) {
        setStatus({ type: 'error', message: error.message })
        return
      }

      setProfile(data)
      setStatus({
        type: 'success',
        message: 'Profile updated in Supabase successfully.',
      })
    } catch (err) {
      setStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to save profile.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    await supabase.auth.signOut()
    setSigningOut(false)
  }

  const formatDate = (iso?: string) => {
    if (!iso) return 'Just now'
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  return (
    <div className="dashboard-shell">
      <div className="dashboard-card">
        <div className="dashboard-top">
          <div className="user-summary">
            <div className="avatar-circle">
              {(fullName || user.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="sync-pill">
                <Database size={13} />
                <span>Synced with Supabase</span>
              </div>
              <h1 className="dashboard-title">
                {fullName || 'Welcome!'}
              </h1>
              <p className="dashboard-email">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            className="logout-btn"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? (
              <Loader2 size={16} className="spin" />
            ) : (
              <LogOut size={16} />
            )}
            <span>Logout</span>
          </button>
        </div>

        <div className="meta-grid">
          <div className="meta-item">
            <span className="meta-label">
              <Mail size={14} /> Email
            </span>
            <span className="meta-value">{user.email}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">
              <Calendar size={14} /> Joined
            </span>
            <span className="meta-value">
              {formatDate(profile?.created_at ?? user.created_at)}
            </span>
          </div>
          <div className="meta-item meta-full">
            <span className="meta-label">Supabase User ID</span>
            <code className="meta-code">{user.id}</code>
          </div>
        </div>

        {status && (
          <div
            className={`alert ${status.type === 'error' ? 'alert-error' : 'alert-success'}`}
            role="alert"
          >
            {status.type === 'error' ? (
              <AlertCircle size={18} className="alert-icon" />
            ) : (
              <CheckCircle2 size={18} className="alert-icon" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        {loadingProfile ? (
          <div className="loading-inline">
            <Loader2 size={20} className="spin" />
            <span>Loading profile from Supabase...</span>
          </div>
        ) : (
          <form className="profile-form" onSubmit={handleSaveProfile}>
            <h2 className="section-heading">Profile Details (public.profiles)</h2>

            <div className="form-row">
              <div className="field-group">
                <label htmlFor="profile-name" className="field-label">
                  Full Name
                </label>
                <div className="input-wrap">
                  <User size={17} className="input-icon" />
                  <input
                    id="profile-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="profile-phone" className="field-label">
                  Phone Number
                </label>
                <div className="input-wrap">
                  <Phone size={17} className="input-icon" />
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    disabled={saving}
                  />
                </div>
              </div>
            </div>

            <div className="profile-actions">
              <span className="updated-note">
                Last updated: {formatDate(profile?.updated_at)}
              </span>
              <button type="submit" className="primary-btn compact-btn" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Save to Supabase</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
