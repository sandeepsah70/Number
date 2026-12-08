import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { DEFAULT_ACTIVE_INDIAN_NUMBER } from '../data/numbers'
import {
  isAdminUser,
  supabase,
  type AssignedNumber,
  type AuthEvent,
  type DefaultActiveNumber,
  type NumberMessage,
  type NumberOrder,
  type UserProfile,
} from '../lib/supabase'
import { CountryFlagIcon } from './BrandIcons'

interface AdminPanelProps {
  user: SupabaseUser | null
  onGoHome: () => void
}

type AdminTab = 'orders' | 'active-numbers' | 'users' | 'activity'

export function AdminPanel({ user, onGoHome }: AdminPanelProps) {
  const [adminUsername, setAdminUsername] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const [tab, setTab] = useState<AdminTab>('orders')
  const [search, setSearch] = useState('')
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [copiedUtrId, setCopiedUtrId] = useState<string | null>(null)

  const [profiles, setProfiles] = useState<UserProfile[]>([])
  const [events, setEvents] = useState<AuthEvent[]>([])
  const [orders, setOrders] = useState<NumberOrder[]>([])
  const [assignedNumbers, setAssignedNumbers] = useState<AssignedNumber[]>([])
  const [messages, setMessages] = useState<NumberMessage[]>([])
  const [defaultNumbers, setDefaultNumbers] = useState<DefaultActiveNumber[]>(
    []
  )

  // Global All-Users control state (default 7011039707)
  const [globalPhone, setGlobalPhone] = useState(DEFAULT_ACTIVE_INDIAN_NUMBER)
  const [globalSender, setGlobalSender] = useState('SMS / OTP')
  const [globalSmsText, setGlobalSmsText] = useState('')
  const [globalBusy, setGlobalBusy] = useState(false)

  // Active Number Assignment form state
  const [targetUserId, setTargetUserId] = useState('')
  const [assignPhone, setAssignPhone] = useState(DEFAULT_ACTIVE_INDIAN_NUMBER)
  const [assignCountry, setAssignCountry] = useState<'IN' | 'US'>('IN')
  const [assigningNumber, setAssigningNumber] = useState(false)

  // Per-assigned-number message draft state
  const [senderDrafts, setSenderDrafts] = useState<Record<string, string>>({})
  const [messageDrafts, setMessageDrafts] = useState<Record<string, string>>({})
  const [sendingForId, setSendingForId] = useState<string | null>(null)

  const authorized = isAdminUser(user)

  const fetchAdminRecords = useCallback(async () => {
    const [profRes, evtRes, ordRes, numRes, msgRes, defRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('auth_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(250),
      supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('assigned_numbers')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('number_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300),
      supabase
        .from('default_active_numbers')
        .select('*')
        .order('created_at', { ascending: false }),
    ])

    return { profRes, evtRes, ordRes, numRes, msgRes, defRes }
  }, [])

  const applyFetchedData = useCallback(
    (res: Awaited<ReturnType<typeof fetchAdminRecords>>) => {
      const { profRes, evtRes, ordRes, numRes, msgRes, defRes } = res
      const err =
        profRes.error ||
        evtRes.error ||
        ordRes.error ||
        numRes.error ||
        msgRes.error ||
        defRes.error
      if (err) {
        setDataError(err.message)
        return
      }
      const nextProfiles = (profRes.data as UserProfile[]) ?? []
      setProfiles(nextProfiles)
      setEvents((evtRes.data as AuthEvent[]) ?? [])
      setOrders((ordRes.data as NumberOrder[]) ?? [])
      setAssignedNumbers((numRes.data as AssignedNumber[]) ?? [])
      setMessages((msgRes.data as NumberMessage[]) ?? [])
      setDefaultNumbers((defRes.data as DefaultActiveNumber[]) ?? [])

      setTargetUserId((prev) => {
        if (prev && nextProfiles.some((p) => p.id === prev)) return prev
        const firstCustomer = nextProfiles.find((p) => p.id !== user?.id)
        return firstCustomer?.id || nextProfiles[0]?.id || ''
      })
    },
    [user?.id]
  )

  const refreshAdminData = async () => {
    if (!authorized) return
    setLoadingData(true)
    setDataError(null)
    const res = await fetchAdminRecords()
    applyFetchedData(res)
    setLoadingData(false)
  }

  useEffect(() => {
    if (!authorized) return
    let active = true

    fetchAdminRecords().then((res) => {
      if (!active) return
      applyFetchedData(res)
      setLoadingData(false)
    })

    return () => {
      active = false
    }
  }, [authorized, fetchAdminRecords, applyFetchedData])

  const showTempNotice = (msg: string) => {
    setActionNotice(msg)
    window.setTimeout(() => {
      setActionNotice((cur) => (cur === msg ? null : cur))
    }, 3500)
  }

  const handleAdminLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setAuthError(null)
    setAuthLoading(true)

    try {
      const rawUser = adminUsername.trim().toLowerCase()
      const rawPass = adminPassword.trim()

      let loginEmail = rawUser
      let loginPass = rawPass

      if (rawUser === 'admin' && rawPass === 'admin') {
        loginEmail = 'admin@virtualnumber.in'
        loginPass = 'Admin@2026!'
      } else if (rawUser === 'admin') {
        setAuthError('Invalid admin password.')
        return
      } else if (!rawUser.includes('@')) {
        setAuthError('Invalid admin username or password.')
        return
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPass,
      })

      if (error) {
        setAuthError('Invalid admin username or password.')
        return
      }

      if (!isAdminUser(data.user)) {
        await supabase.auth.signOut()
        setAuthError(
          'Access denied: this account does not have Admin privileges.'
        )
        return
      }
    } finally {
      setAuthLoading(false)
    }
  }

  const handleOrderAction = async (
    orderId: string,
    nextStatus: 'active' | 'pending' | 'rejected'
  ) => {
    setUpdatingOrderId(orderId)
    setDataError(null)

    const expiryDate = new Date()
    expiryDate.setDate(expiryDate.getDate() + 30)
    const expiresAt = nextStatus === 'active' ? expiryDate.toISOString() : null

    const { data, error } = await supabase
      .from('orders')
      .update({ status: nextStatus, expires_at: expiresAt })
      .eq('id', orderId)
      .select('*')
      .single()

    if (error) {
      setDataError(error.message)
    } else if (data) {
      setOrders((prev) =>
        prev.map((item) => (item.id === orderId ? (data as NumberOrder) : item))
      )
      showTempNotice(
        nextStatus === 'active'
          ? 'Payment marked Successful.'
          : `Order updated to ${nextStatus}.`
      )
    }

    setUpdatingOrderId(null)
  }

  const handleDeleteUser = async (profile: UserProfile) => {
    if (profile.id === user?.id) {
      setDataError('Cannot delete your own active admin account.')
      return
    }
    const ok = window.confirm(
      `Delete registered user "${profile.full_name || profile.email}" (${profile.phone || profile.email})? This removes their account, login history, and orders permanently.`
    )
    if (!ok) return

    setBusyId(profile.id)
    setDataError(null)

    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', profile.id)

    if (error) {
      setDataError(error.message)
    } else {
      setProfiles((prev) => prev.filter((p) => p.id !== profile.id))
      setEvents((prev) => prev.filter((e) => e.user_id !== profile.id))
      setOrders((prev) => prev.filter((o) => o.user_id !== profile.id))
      setAssignedNumbers((prev) =>
        prev.filter((a) => a.user_id !== profile.id)
      )
      setMessages((prev) => prev.filter((m) => m.user_id !== profile.id))
      showTempNotice('Registered user deleted successfully.')
    }
    setBusyId(null)
  }

  const handleDeleteEvent = async (eventId: string) => {
    setBusyId(eventId)
    setDataError(null)

    const { error } = await supabase
      .from('auth_events')
      .delete()
      .eq('id', eventId)

    if (error) {
      setDataError(error.message)
    } else {
      setEvents((prev) => prev.filter((e) => e.id !== eventId))
      showTempNotice('Login / Signup event deleted.')
    }
    setBusyId(null)
  }

  const handleClearAllEvents = async () => {
    if (events.length === 0) return
    const ok = window.confirm(
      `Delete all ${events.length} Login & Signup event records?`
    )
    if (!ok) return

    setBusyId('clear-events')
    setDataError(null)

    const { error } = await supabase
      .from('auth_events')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (error) {
      setDataError(error.message)
    } else {
      setEvents([])
      showTempNotice('All Login & Signup events cleared.')
    }
    setBusyId(null)
  }

  const handleAssignActiveNumber = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setDataError(null)

    const cleanPhone = assignPhone.trim()
    if (!targetUserId) {
      setDataError('Please select a registered user first.')
      return
    }
    if (!cleanPhone) {
      setDataError('Please enter a virtual number (e.g. 7011039707).')
      return
    }

    setAssigningNumber(true)
    try {
      const { data, error } = await supabase
        .from('assigned_numbers')
        .upsert(
          {
            user_id: targetUserId,
            phone_number: cleanPhone,
            country: assignCountry,
            is_active: true,
          },
          { onConflict: 'user_id,phone_number' }
        )
        .select('*')
        .single()

      if (error) {
        setDataError(error.message)
        return
      }

      const saved = data as AssignedNumber
      setAssignedNumbers((prev) => {
        const filtered = prev.filter((item) => item.id !== saved.id)
        return [saved, ...filtered]
      })
      showTempNotice(
        `Number ${saved.phone_number} is now Active on the user's dashboard!`
      )
    } finally {
      setAssigningNumber(false)
    }
  }

  const handleRemoveActiveNumber = async (item: AssignedNumber) => {
    const ok = window.confirm(
      `Remove active number ${item.phone_number} from this user's dashboard?`
    )
    if (!ok) return

    setBusyId(item.id)
    setDataError(null)

    const { error } = await supabase
      .from('assigned_numbers')
      .delete()
      .eq('id', item.id)

    if (error) {
      setDataError(error.message)
    } else {
      setAssignedNumbers((prev) => prev.filter((n) => n.id !== item.id))
      setMessages((prev) =>
        prev.filter((m) => m.assigned_number_id !== item.id)
      )
      showTempNotice(
        `Active number ${item.phone_number} removed from user's dashboard.`
      )
    }
    setBusyId(null)
  }

  const handleSendMessage = async (
    e: FormEvent<HTMLFormElement>,
    assigned: AssignedNumber
  ) => {
    e.preventDefault()
    const msgText = (messageDrafts[assigned.id] || '').trim()
    const senderText = (senderDrafts[assigned.id] || 'SMS / OTP').trim()
    if (!msgText) return

    setSendingForId(assigned.id)
    setDataError(null)

    const { data, error } = await supabase
      .from('number_messages')
      .insert({
        assigned_number_id: assigned.id,
        user_id: assigned.user_id,
        sender_label: senderText || 'SMS / OTP',
        message: msgText,
      })
      .select('*')
      .single()

    if (error) {
      setDataError(error.message)
    } else if (data) {
      setMessages((prev) => [data as NumberMessage, ...prev])
      setMessageDrafts((prev) => ({ ...prev, [assigned.id]: '' }))
      showTempNotice(`Message sent to ${assigned.phone_number}!`)
    }

    setSendingForId(null)
  }

  const handleGlobalAddNumber = async () => {
    const cleanPhone = globalPhone.trim()
    if (!cleanPhone) {
      setDataError('Please enter a number (e.g. 7011039707).')
      return
    }
    setGlobalBusy(true)
    setDataError(null)
    try {
      const { error: defErr } = await supabase
        .from('default_active_numbers')
        .upsert(
          {
            phone_number: cleanPhone,
            country: 'IN',
            auto_assign_on_signup: true,
          },
          { onConflict: 'phone_number' }
        )
      if (defErr) {
        setDataError(defErr.message)
        return
      }

      if (profiles.length > 0) {
        const rows = profiles.map((p) => ({
          user_id: p.id,
          phone_number: cleanPhone,
          country: 'IN' as const,
          is_active: true,
        }))
        const { error: assignErr } = await supabase
          .from('assigned_numbers')
          .upsert(rows, { onConflict: 'user_id,phone_number' })
        if (assignErr) {
          setDataError(assignErr.message)
          return
        }
      }

      await refreshAdminData()
      showTempNotice(
        `${cleanPhone} added as Active for ALL users & auto-enabled for new signups!`
      )
    } finally {
      setGlobalBusy(false)
    }
  }

  const handleGlobalRemoveNumber = async () => {
    const cleanPhone = globalPhone.trim()
    if (!cleanPhone) return
    const ok = window.confirm(
      `Remove ${cleanPhone} from ALL users' My Numbers and disable auto-assign for new signups?`
    )
    if (!ok) return

    setGlobalBusy(true)
    setDataError(null)
    try {
      await supabase
        .from('default_active_numbers')
        .upsert(
          {
            phone_number: cleanPhone,
            country: 'IN',
            auto_assign_on_signup: false,
          },
          { onConflict: 'phone_number' }
        )

      const { error: delErr } = await supabase
        .from('assigned_numbers')
        .delete()
        .eq('phone_number', cleanPhone)
      if (delErr) {
        setDataError(delErr.message)
        return
      }

      await refreshAdminData()
      showTempNotice(`${cleanPhone} removed from ALL users' dashboards.`)
    } finally {
      setGlobalBusy(false)
    }
  }

  const handleBroadcastSms = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const cleanPhone = globalPhone.trim()
    const cleanMsg = globalSmsText.trim()
    const cleanSender = globalSender.trim() || 'SMS / OTP'
    if (!cleanPhone || !cleanMsg) return

    const targets = assignedNumbers.filter(
      (a) => a.phone_number === cleanPhone && a.is_active
    )
    if (targets.length === 0) {
      setDataError(
        `No users currently have ${cleanPhone} active. Click "Add to ALL Users" first.`
      )
      return
    }

    setGlobalBusy(true)
    setDataError(null)
    try {
      const rows = targets.map((t) => ({
        assigned_number_id: t.id,
        user_id: t.user_id,
        sender_label: cleanSender,
        message: cleanMsg,
      }))
      const { data, error } = await supabase
        .from('number_messages')
        .insert(rows)
        .select('*')

      if (error) {
        setDataError(error.message)
        return
      }

      if (data) {
        setMessages((prev) => [...(data as NumberMessage[]), ...prev])
      }
      setGlobalSmsText('')
      showTempNotice(
        `SMS sent to ${targets.length} user(s) on ${cleanPhone}!`
      )
    } finally {
      setGlobalBusy(false)
    }
  }

  const handleDeleteMessage = async (msgId: string) => {
    setBusyId(msgId)
    const { error } = await supabase
      .from('number_messages')
      .delete()
      .eq('id', msgId)

    if (error) {
      setDataError(error.message)
    } else {
      setMessages((prev) => prev.filter((m) => m.id !== msgId))
      showTempNotice('Message deleted.')
    }
    setBusyId(null)
  }

  const handleCopyUtr = async (orderId: string, utr: string) => {
    try {
      await navigator.clipboard.writeText(utr)
      setCopiedUtrId(orderId)
      setTimeout(() => setCopiedUtrId(null), 1800)
    } catch {
      setCopiedUtrId(null)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  const getOrderStatusLabel = (status: NumberOrder['status']) => {
    switch (status) {
      case 'active':
        return 'Successful'
      case 'pending':
        return 'Pending'
      case 'rejected':
        return 'Rejected'
      case 'expired':
        return 'Expired'
    }
  }

  // Gate: Admin Login Screen (Username: admin / Password: admin)
  if (!authorized) {
    return (
      <div className="auth-page admin-login-bg">
        <div className="auth-card">
          <div className="auth-top-bar">
            <button
              type="button"
              className="auth-back-btn"
              onClick={onGoHome}
            >
              <ArrowLeft size={17} />
              <span>Back to Website</span>
            </button>
            <span className="auth-secure-tag">
              <ShieldCheck size={14} /> Admin Only
            </span>
          </div>

          <div className="auth-logo-block">
            <div className="vn-logo-square admin-badge-icon">
              <ShieldCheck size={28} />
            </div>
            <h1 className="auth-heading">Admin Login</h1>
            <p className="auth-subheading">
              Sign in to manage users, active numbers (7011039707), messages,
              and UTR payment approvals.
            </p>
          </div>

          {user && !authorized && (
            <div className="vn-alert vn-alert-error">
              <AlertCircle size={18} className="vn-alert-icon" />
              <span>
                Currently signed in as <strong>{user.email}</strong> (non-admin).
                Sign in with Admin credentials below.
              </span>
            </div>
          )}

          {authError && (
            <div className="vn-alert vn-alert-error" role="alert">
              <AlertCircle size={18} className="vn-alert-icon" />
              <span>{authError}</span>
            </div>
          )}

          <form className="vn-form" onSubmit={handleAdminLogin}>
            <div className="vn-field">
              <label htmlFor="admin-username">Admin Username</label>
              <div className="vn-input-box">
                <User size={17} className="vn-input-icon" />
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  placeholder="admin"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  required
                  disabled={authLoading}
                />
              </div>
            </div>

            <div className="vn-field">
              <label htmlFor="admin-password">Admin Password</label>
              <div className="vn-input-box">
                <Lock size={17} className="vn-input-icon" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="admin"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                  disabled={authLoading}
                />
                <button
                  type="button"
                  className="vn-eye-btn"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="vn-submit-btn"
              disabled={authLoading}
            >
              {authLoading ? (
                <>
                  <Loader2 size={18} className="spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Login to Admin Panel</span>
              )}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Filter records by search term
  const q = search.trim().toLowerCase()
  const filteredProfiles = profiles.filter(
    (p) =>
      !q ||
      p.full_name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q)
  )
  const filteredEvents = events.filter(
    (e) =>
      !q ||
      e.full_name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.phone.toLowerCase().includes(q) ||
      e.event_type.toLowerCase().includes(q)
  )
  const filteredOrders = orders.filter(
    (o) =>
      !q ||
      o.user_name.toLowerCase().includes(q) ||
      o.user_email.toLowerCase().includes(q) ||
      o.user_phone.toLowerCase().includes(q) ||
      o.virtual_number.toLowerCase().includes(q) ||
      o.utr_number.toLowerCase().includes(q) ||
      o.status.toLowerCase().includes(q)
  )

  const profileById = new Map(profiles.map((p) => [p.id, p]))
  const filteredAssigned = assignedNumbers.filter((a) => {
    const owner = profileById.get(a.user_id)
    return (
      !q ||
      a.phone_number.toLowerCase().includes(q) ||
      (owner?.full_name.toLowerCase().includes(q) ?? false) ||
      (owner?.email.toLowerCase().includes(q) ?? false) ||
      (owner?.phone.toLowerCase().includes(q) ?? false)
    )
  })

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length
  const successfulOrdersCount = orders.filter(
    (o) => o.status === 'active'
  ).length

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="vn-brand">
            <span className="vn-brand-icon admin-dark-icon">
              <ShieldCheck size={18} />
            </span>
            <div>
              <span className="vn-brand-text">Virtual Number Admin</span>
              <span className="admin-sub-badge">Live Supabase Sync</span>
            </div>
          </div>

          <div className="admin-top-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => void refreshAdminData()}
              disabled={loadingData}
            >
              <RefreshCw size={16} className={loadingData ? 'spin' : ''} />
              <span>Refresh</span>
            </button>
            <button type="button" className="btn-ghost" onClick={onGoHome}>
              <ArrowLeft size={16} />
              <span>Website</span>
            </button>
            <button
              type="button"
              className="btn-danger-sm"
              onClick={handleSignOut}
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="admin-content">
        {/* Stat Cards */}
        <div className="admin-stats-grid">
          <div className="stat-card">
            <div className="stat-icon amber">
              <Clock size={20} />
            </div>
            <div>
              <span className="stat-label">Pending Payments</span>
              <strong className="stat-value">{pendingOrdersCount}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <span className="stat-label">Successful Payments</span>
              <strong className="stat-value">{successfulOrdersCount}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">
              <Users size={20} />
            </div>
            <div>
              <span className="stat-label">Registered Users</span>
              <strong className="stat-value">{profiles.length}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon indigo">
              <Phone size={20} />
            </div>
            <div>
              <span className="stat-label">Active Dashboard Numbers</span>
              <strong className="stat-value">{assignedNumbers.length}</strong>
            </div>
          </div>
        </div>

        {dataError && (
          <div className="vn-alert vn-alert-error" role="alert">
            <AlertCircle size={18} className="vn-alert-icon" />
            <span>{dataError}</span>
          </div>
        )}

        {actionNotice && (
          <div className="vn-alert vn-alert-success" role="status">
            <CheckCircle2 size={18} className="vn-alert-icon" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Controls: Tabs + Search */}
        <div className="admin-toolbar">
          <div className="admin-tabs">
            <button
              type="button"
              className={`admin-tab-btn ${tab === 'orders' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              <CreditCard size={16} />
              <span>Payments &amp; UTR ({orders.length})</span>
              {pendingOrdersCount > 0 && (
                <span className="pending-count-dot">{pendingOrdersCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`admin-tab-btn ${tab === 'active-numbers' ? 'active' : ''}`}
              onClick={() => setTab('active-numbers')}
            >
              <MessageSquare size={16} />
              <span>
                Active Numbers &amp; Messages ({assignedNumbers.length})
              </span>
            </button>
            <button
              type="button"
              className={`admin-tab-btn ${tab === 'users' ? 'active' : ''}`}
              onClick={() => setTab('users')}
            >
              <Users size={16} />
              <span>Registered Users ({profiles.length})</span>
            </button>
            <button
              type="button"
              className={`admin-tab-btn ${tab === 'activity' ? 'active' : ''}`}
              onClick={() => setTab('activity')}
            >
              <Activity size={16} />
              <span>Login &amp; Signup Events ({events.length})</span>
            </button>
          </div>

          <div className="admin-search-box">
            <Search size={16} className="vn-input-icon" />
            <input
              type="search"
              placeholder="Search UTR, name, number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* ==================== TAB: ACTIVE NUMBERS & MESSAGES ==================== */}
        {tab === 'active-numbers' ? (
          <div className="content-stack">
            {/* Global All-Users Control Card */}
            <div className="detail-card global-number-card">
              <div className="assigned-number-top" style={{ marginBottom: 12 }}>
                <div>
                  <h2 className="section-label" style={{ marginBottom: 4 }}>
                    Global My Numbers Control ({globalPhone})
                  </h2>
                  <p className="section-sub">
                    Every user who signs up/logs in gets{' '}
                    <strong>{DEFAULT_ACTIVE_INDIAN_NUMBER}</strong> Active in
                    My Numbers automatically. Add, Remove, or Send SMS to all
                    users from here.
                  </p>
                </div>
                {(() => {
                  const def = defaultNumbers.find(
                    (d) => d.phone_number === globalPhone.trim()
                  )
                  const isOn = def?.auto_assign_on_signup ?? false
                  return (
                    <span
                      className={`status-badge ${isOn ? 'status-active' : 'status-rejected'}`}
                    >
                      Auto-Active on Signup: {isOn ? 'ON' : 'OFF'}
                    </span>
                  )
                })()}
              </div>

              <div className="global-controls-row">
                <div className="vn-input-box" style={{ flex: 1, minWidth: 200 }}>
                  <Phone size={16} className="vn-input-icon" />
                  <input
                    type="text"
                    value={globalPhone}
                    onChange={(e) => setGlobalPhone(e.target.value)}
                    placeholder="7011039707"
                  />
                </div>
                <button
                  type="button"
                  className="vn-primary-btn compact-send-btn"
                  disabled={globalBusy}
                  onClick={() => void handleGlobalAddNumber()}
                >
                  <Plus size={15} />
                  <span>Add to ALL Users</span>
                </button>
                <button
                  type="button"
                  className="btn-danger-sm"
                  disabled={globalBusy}
                  onClick={() => void handleGlobalRemoveNumber()}
                >
                  <Trash2 size={15} />
                  <span>Remove from ALL Users</span>
                </button>
              </div>

              <form className="send-msg-form" onSubmit={handleBroadcastSms}>
                <input
                  type="text"
                  className="sender-input"
                  value={globalSender}
                  onChange={(e) => setGlobalSender(e.target.value)}
                  placeholder="SMS / OTP"
                />
                <input
                  type="text"
                  className="msg-text-input"
                  value={globalSmsText}
                  onChange={(e) => setGlobalSmsText(e.target.value)}
                  placeholder={`Send SMS / OTP to ALL users with ${globalPhone} active...`}
                  required
                />
                <button
                  type="submit"
                  className="vn-primary-btn compact-send-btn"
                  disabled={globalBusy}
                >
                  {globalBusy ? (
                    <Loader2 size={15} className="spin" />
                  ) : (
                    <Send size={15} />
                  )}
                  <span>Send SMS to All</span>
                </button>
              </form>
            </div>

            <div className="detail-card">
              <h2 className="section-label" style={{ marginBottom: 6 }}>
                Activate Indian Number for a Single User
              </h2>
              <p className="section-sub" style={{ marginBottom: 18 }}>
                Select a logged-in user and activate{' '}
                <strong>{DEFAULT_ACTIVE_INDIAN_NUMBER}</strong> (or any number)
                on their dashboard. You can then send messages below it or
                remove it anytime.
              </p>

              <form
                className="assign-number-form"
                onSubmit={handleAssignActiveNumber}
              >
                <div className="vn-field">
                  <label htmlFor="assign-user">Select Registered User</label>
                  <select
                    id="assign-user"
                    className="admin-select"
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                    required
                  >
                    {profiles.length === 0 && (
                      <option value="">No registered users found</option>
                    )}
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name || 'User'} — {p.email}{' '}
                        {p.phone ? `(${p.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="vn-field">
                  <label htmlFor="assign-country">Country</label>
                  <select
                    id="assign-country"
                    className="admin-select"
                    value={assignCountry}
                    onChange={(e) =>
                      setAssignCountry(e.target.value as 'IN' | 'US')
                    }
                  >
                    <option value="IN">Indian Number (🇮🇳)</option>
                    <option value="US">US Number (🇺🇸)</option>
                  </select>
                </div>

                <div className="vn-field">
                  <label htmlFor="assign-phone">
                    Number to Activate{' '}
                    <button
                      type="button"
                      className="quick-fill-chip"
                      onClick={() => {
                        setAssignPhone(DEFAULT_ACTIVE_INDIAN_NUMBER)
                        setAssignCountry('IN')
                      }}
                    >
                      Use {DEFAULT_ACTIVE_INDIAN_NUMBER}
                    </button>
                  </label>
                  <div className="vn-input-box">
                    <Phone size={16} className="vn-input-icon" />
                    <input
                      id="assign-phone"
                      type="text"
                      value={assignPhone}
                      onChange={(e) => setAssignPhone(e.target.value)}
                      placeholder="7011039707"
                      required
                    />
                  </div>
                </div>

                <div className="assign-submit-wrap">
                  <button
                    type="submit"
                    className="vn-primary-btn"
                    disabled={assigningNumber || !targetUserId}
                  >
                    {assigningNumber ? (
                      <>
                        <Loader2 size={16} className="spin" />
                        <span>Activating...</span>
                      </>
                    ) : (
                      <>
                        <Plus size={16} />
                        <span>Activate Number</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {filteredAssigned.length === 0 ? (
              <div className="empty-state-card">
                <Phone size={30} className="empty-icon" />
                <h3>No Active Dashboard Numbers Yet</h3>
                <p>
                  Select a user above and click &ldquo;Activate Number&rdquo; to
                  show <strong>{DEFAULT_ACTIVE_INDIAN_NUMBER}</strong> on
                  their dashboard.
                </p>
              </div>
            ) : (
              <div className="assigned-admin-grid">
                {filteredAssigned.map((item) => {
                  const owner = profileById.get(item.user_id)
                  const numMsgs = messages.filter(
                    (m) => m.assigned_number_id === item.id
                  )

                  return (
                    <div key={item.id} className="detail-card">
                      <div className="assigned-number-top">
                        <div className="number-card-info">
                          <span className="flag-box">
                            <CountryFlagIcon country={item.country} size={30} />
                          </span>
                          <div>
                            <div className="assigned-number-title">
                              {item.phone_number}{' '}
                              <span className="status-badge status-active">
                                Active
                              </span>
                            </div>
                            <div className="number-sub">
                              User:{' '}
                              <strong>
                                {owner?.full_name || owner?.email || item.user_id}
                              </strong>{' '}
                              • {owner?.email} ({owner?.phone || 'No phone'})
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn-danger-sm"
                          disabled={busyId === item.id}
                          onClick={() => void handleRemoveActiveNumber(item)}
                        >
                          <Trash2 size={15} />
                          <span>Remove Active Number</span>
                        </button>
                      </div>

                      {/* Send Message to User Dashboard */}
                      <form
                        className="send-msg-form"
                        onSubmit={(e) => void handleSendMessage(e, item)}
                      >
                        <input
                          type="text"
                          className="sender-input"
                          placeholder="Label (e.g. SMS / OTP)"
                          value={senderDrafts[item.id] ?? 'SMS / OTP'}
                          onChange={(e) =>
                            setSenderDrafts((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                        />
                        <input
                          type="text"
                          className="msg-text-input"
                          placeholder={`Type message or OTP to display below ${item.phone_number}...`}
                          value={messageDrafts[item.id] ?? ''}
                          onChange={(e) =>
                            setMessageDrafts((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          required
                        />
                        <button
                          type="submit"
                          className="vn-primary-btn compact-send-btn"
                          disabled={sendingForId === item.id}
                        >
                          {sendingForId === item.id ? (
                            <Loader2 size={15} className="spin" />
                          ) : (
                            <Send size={15} />
                          )}
                          <span>Send Message</span>
                        </button>
                      </form>

                      {/* Sent Messages List */}
                      <div className="assigned-messages-box">
                        <div className="messages-box-header">
                          <span>
                            <MessageSquare size={14} /> Sent Messages Shown on
                            User Dashboard ({numMsgs.length})
                          </span>
                        </div>
                        {numMsgs.length === 0 ? (
                          <div className="messages-empty">
                            No messages sent to {item.phone_number} yet.
                          </div>
                        ) : (
                          <div className="messages-list">
                            {numMsgs.map((msg) => (
                              <div key={msg.id} className="message-item">
                                <div className="message-item-top">
                                  <span className="message-sender-pill">
                                    {msg.sender_label}
                                  </span>
                                  <div className="message-item-actions">
                                    <span className="message-time">
                                      {formatDateTime(msg.created_at)}
                                    </span>
                                    <button
                                      type="button"
                                      className="action-btn reject"
                                      disabled={busyId === msg.id}
                                      onClick={() =>
                                        void handleDeleteMessage(msg.id)
                                      }
                                      title="Delete message"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>
                                <p className="admin-msg-text">{msg.message}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          /* ==================== TABLES (ORDERS / USERS / ACTIVITY) ==================== */
          <div className="detail-card table-card">
            {tab === 'activity' && events.length > 0 && (
              <div className="table-top-actions">
                <span className="table-top-note">
                  Showing {filteredEvents.length} login &amp; signup records
                </span>
                <button
                  type="button"
                  className="btn-danger-sm"
                  disabled={busyId === 'clear-events'}
                  onClick={() => void handleClearAllEvents()}
                >
                  <Trash2 size={14} />
                  <span>Clear All Events</span>
                </button>
              </div>
            )}

            {loadingData && profiles.length === 0 ? (
              <div className="empty-state-card">
                <Loader2 size={24} className="spin" />
                <p>Loading records from Supabase...</p>
              </div>
            ) : tab === 'orders' ? (
              <div className="table-scroll">
                <table className="vn-table">
                  <thead>
                    <tr>
                      <th>Customer Details</th>
                      <th>Virtual Number &amp; Amount</th>
                      <th>UTR / Payment Details</th>
                      <th>Submitted Time</th>
                      <th>Status</th>
                      <th>Admin Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="table-empty">
                          No customer payments or UTR submissions yet.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td>
                            <div>
                              <strong>{ord.user_name || 'Customer'}</strong>
                            </div>
                            <div className="table-sub">{ord.user_email}</div>
                            <div className="table-sub">
                              Phone: <strong>{ord.user_phone || '—'}</strong>
                            </div>
                          </td>
                          <td>
                            <div className="table-number-cell">
                              <CountryFlagIcon country={ord.country} size={22} />
                              <strong>{ord.virtual_number}</strong>
                            </div>
                            <div className="table-sub">
                              Amount: <strong>{ord.price_display}</strong> (
                              {ord.country === 'IN' ? 'India' : 'USA'})
                            </div>
                          </td>
                          <td>
                            <div className="utr-detail-cell">
                              <code className="utr-code-highlight">
                                {ord.utr_number}
                              </code>
                              <button
                                type="button"
                                className="mini-copy-btn"
                                onClick={() =>
                                  void handleCopyUtr(ord.id, ord.utr_number)
                                }
                                title="Copy UTR Number"
                              >
                                {copiedUtrId === ord.id ? (
                                  <Check size={13} />
                                ) : (
                                  <Copy size={13} />
                                )}
                              </button>
                            </div>
                            <div className="table-sub">{ord.payment_method}</div>
                          </td>
                          <td>{formatDateTime(ord.created_at)}</td>
                          <td>
                            <span
                              className={`status-badge status-${ord.status}`}
                            >
                              {getOrderStatusLabel(ord.status)}
                            </span>
                          </td>
                          <td>
                            <div className="order-actions">
                              {ord.status !== 'active' && (
                                <button
                                  type="button"
                                  className="action-btn approve"
                                  disabled={updatingOrderId === ord.id}
                                  onClick={() =>
                                    void handleOrderAction(ord.id, 'active')
                                  }
                                >
                                  <Check size={14} /> Mark Successful
                                </button>
                              )}
                              {ord.status !== 'pending' && (
                                <button
                                  type="button"
                                  className="action-btn pending-btn"
                                  disabled={updatingOrderId === ord.id}
                                  onClick={() =>
                                    void handleOrderAction(ord.id, 'pending')
                                  }
                                >
                                  <Clock size={14} /> Pending
                                </button>
                              )}
                              {ord.status !== 'rejected' && (
                                <button
                                  type="button"
                                  className="action-btn reject"
                                  disabled={updatingOrderId === ord.id}
                                  onClick={() =>
                                    void handleOrderAction(ord.id, 'rejected')
                                  }
                                >
                                  <X size={14} /> Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : tab === 'users' ? (
              <div className="table-scroll">
                <table className="vn-table">
                  <thead>
                    <tr>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Phone Number</th>
                      <th>Logins</th>
                      <th>Last Login</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProfiles.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="table-empty">
                          No registered users found.
                        </td>
                      </tr>
                    ) : (
                      filteredProfiles.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <strong>{p.full_name || '—'}</strong>
                            {p.id === user?.id && (
                              <span className="admin-self-tag">Admin</span>
                            )}
                          </td>
                          <td>{p.email}</td>
                          <td>
                            <span className="phone-cell">
                              <Phone size={13} /> {p.phone || '—'}
                            </span>
                          </td>
                          <td>
                            <span className="count-pill">{p.login_count}</span>
                          </td>
                          <td>{formatDateTime(p.last_login_at)}</td>
                          <td>
                            <div className="order-actions">
                              <button
                                type="button"
                                className="action-btn assign-btn"
                                onClick={() => {
                                  setTargetUserId(p.id)
                                  setAssignPhone(DEFAULT_ACTIVE_INDIAN_NUMBER)
                                  setAssignCountry('IN')
                                  setTab('active-numbers')
                                }}
                              >
                                <Phone size={13} /> Assign {DEFAULT_ACTIVE_INDIAN_NUMBER}
                              </button>
                              {p.id !== user?.id && (
                                <button
                                  type="button"
                                  className="action-btn reject"
                                  disabled={busyId === p.id}
                                  onClick={() => void handleDeleteUser(p)}
                                >
                                  <Trash2 size={13} /> Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="vn-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Phone Number</th>
                      <th>Date &amp; Time</th>
                      <th>Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="table-empty">
                          No signup or login events yet.
                        </td>
                      </tr>
                    ) : (
                      filteredEvents.map((ev) => (
                        <tr key={ev.id}>
                          <td>
                            <span
                              className={`status-badge ${ev.event_type === 'signup' ? 'status-active' : 'status-login'}`}
                            >
                              {ev.event_type.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <strong>{ev.full_name || '—'}</strong>
                          </td>
                          <td>{ev.email}</td>
                          <td>{ev.phone || '—'}</td>
                          <td>{formatDateTime(ev.created_at)}</td>
                          <td>
                            <button
                              type="button"
                              className="action-btn reject"
                              disabled={busyId === ev.id}
                              onClick={() => void handleDeleteEvent(ev.id)}
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
