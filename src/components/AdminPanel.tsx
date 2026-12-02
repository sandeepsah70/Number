import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import {
  isAdminUser,
  supabase,
  type AuthEvent,
  type NumberOrder,
  type UserProfile,
} from '../lib/supabase'
import { CountryFlagIcon, WhatsAppIcon } from './BrandIcons'

interface AdminPanelProps {
  user: SupabaseUser | null
  onGoHome: () => void
}

type AdminTab = 'users' | 'activity' | 'orders'

export function AdminPanel({ user, onGoHome }: AdminPanelProps) {
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const [tab, setTab] = useState<AdminTab>('users')
  const [search, setSearch] = useState('')
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState<string | null>(null)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)

  const [profiles, setProfiles] = useState<UserProfile[]>([])
  const [events, setEvents] = useState<AuthEvent[]>([])
  const [orders, setOrders] = useState<NumberOrder[]>([])

  const authorized = isAdminUser(user)

  const fetchAdminRecords = useCallback(async () => {
    const [profRes, evtRes, ordRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('auth_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false }),
    ])

    return { profRes, evtRes, ordRes }
  }, [])

  const refreshAdminData = async () => {
    if (!authorized) return
    setLoadingData(true)
    setDataError(null)
    const { profRes, evtRes, ordRes } = await fetchAdminRecords()
    if (profRes.error || evtRes.error || ordRes.error) {
      setDataError(
        profRes.error?.message ||
          evtRes.error?.message ||
          ordRes.error?.message ||
          'Failed to load admin records.'
      )
    } else {
      setProfiles((profRes.data as UserProfile[]) ?? [])
      setEvents((evtRes.data as AuthEvent[]) ?? [])
      setOrders((ordRes.data as NumberOrder[]) ?? [])
    }
    setLoadingData(false)
  }

  useEffect(() => {
    if (!authorized) return
    let active = true

    fetchAdminRecords().then(({ profRes, evtRes, ordRes }) => {
      if (!active) return
      if (profRes.error || evtRes.error || ordRes.error) {
        setDataError(
          profRes.error?.message ||
            evtRes.error?.message ||
            ordRes.error?.message ||
            'Failed to load admin records.'
        )
      } else {
        setProfiles((profRes.data as UserProfile[]) ?? [])
        setEvents((evtRes.data as AuthEvent[]) ?? [])
        setOrders((ordRes.data as NumberOrder[]) ?? [])
      }
      setLoadingData(false)
    })

    return () => {
      active = false
    }
  }, [authorized, fetchAdminRecords])

  const handleAdminLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setAuthError(null)
    setAuthLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: adminEmail.trim().toLowerCase(),
        password: adminPassword,
      })

      if (error) {
        setAuthError(error.message)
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
    nextStatus: 'active' | 'rejected'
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
    }

    setUpdatingOrderId(null)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Gate: Admin Login Screen
  if (!authorized) {
    return (
      <div className="auth-page admin-login-bg">
        <div className="auth-card">
          <button
            type="button"
            className="auth-back-btn"
            onClick={onGoHome}
          >
            <ArrowLeft size={17} />
            <span>Back to Website</span>
          </button>

          <div className="auth-logo-block">
            <div className="vn-logo-square admin-badge-icon">
              <ShieldCheck size={28} />
            </div>
            <h1 className="auth-heading">Admin Panel</h1>
            <p className="auth-subheading">
              Sign in with your Admin credentials to view all users, signups,
              logins &amp; UPI payments.
            </p>
          </div>

          {user && !authorized && (
            <div className="vn-alert vn-alert-error">
              <AlertCircle size={18} className="vn-alert-icon" />
              <span>
                Currently signed in as <strong>{user.email}</strong> (non-admin).
                Sign in with an Admin account below.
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
              <label htmlFor="admin-email">Admin Email</label>
              <div className="vn-input-box">
                <Mail size={17} className="vn-input-icon" />
                <input
                  id="admin-email"
                  type="email"
                  placeholder="admin@virtualnumber.in"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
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
                  placeholder="Enter admin password"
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
                  <span>Verifying Admin...</span>
                </>
              ) : (
                <span>Sign In to Admin Panel</span>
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

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length
  const activeOrdersCount = orders.filter((o) => o.status === 'active').length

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
              <Activity size={20} />
            </div>
            <div>
              <span className="stat-label">Signup &amp; Login Events</span>
              <strong className="stat-value">{events.length}</strong>
            </div>
          </div>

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
              <span className="stat-label">Active Numbers</span>
              <strong className="stat-value">{activeOrdersCount}</strong>
            </div>
          </div>
        </div>

        {dataError && (
          <div className="vn-alert vn-alert-error" role="alert">
            <AlertCircle size={18} className="vn-alert-icon" />
            <span>{dataError}</span>
          </div>
        )}

        {/* Controls: Tabs + Search */}
        <div className="admin-toolbar">
          <div className="admin-tabs">
            <button
              type="button"
              className={`admin-tab-btn ${tab === 'users' ? 'active' : ''}`}
              onClick={() => setTab('users')}
            >
              <Users size={16} />
              <span>All Users ({profiles.length})</span>
            </button>
            <button
              type="button"
              className={`admin-tab-btn ${tab === 'activity' ? 'active' : ''}`}
              onClick={() => setTab('activity')}
            >
              <Activity size={16} />
              <span>Login / Signup Log ({events.length})</span>
            </button>
            <button
              type="button"
              className={`admin-tab-btn ${tab === 'orders' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              <CreditCard size={16} />
              <span>UPI Orders ({orders.length})</span>
            </button>
          </div>

          <div className="admin-search-box">
            <Search size={16} className="vn-input-icon" />
            <input
              type="search"
              placeholder="Search name, email, phone, UTR..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Tables */}
        <div className="detail-card table-card">
          {loadingData && profiles.length === 0 ? (
            <div className="empty-state-card">
              <Loader2 size={24} className="spin" />
              <p>Loading records from Supabase...</p>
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
                    <th>Signed Up</th>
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
                        </td>
                        <td>{p.email}</td>
                        <td>
                          {p.phone ? (
                            <a
                              href={`https://wa.me/${p.phone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="phone-cell wa-phone-link"
                              title="Message on WhatsApp"
                            >
                              <WhatsAppIcon size={15} /> {p.phone}
                            </a>
                          ) : (
                            <span className="phone-cell">
                              <Phone size={13} /> —
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="count-pill">{p.login_count}</span>
                        </td>
                        <td>{formatDateTime(p.last_login_at)}</td>
                        <td>{formatDateTime(p.created_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : tab === 'activity' ? (
            <div className="table-scroll">
              <table className="vn-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Phone Number</th>
                    <th>Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="table-empty">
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
                    <th>User &amp; Phone</th>
                    <th>Virtual Number</th>
                    <th>Amount</th>
                    <th>UTR / Ref ID</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="table-empty">
                        No virtual number orders submitted yet.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td>
                          <div>
                            <strong>{ord.user_name || 'User'}</strong>
                          </div>
                          <div className="table-sub">
                            {ord.user_email} • {ord.user_phone || 'No phone'}
                          </div>
                        </td>
                        <td>
                          <div className="table-number-cell">
                            <CountryFlagIcon country={ord.country} size={22} />
                            <strong>{ord.virtual_number}</strong>
                          </div>
                        </td>
                        <td>{ord.price_display}</td>
                        <td>
                          <code>{ord.utr_number}</code>
                        </td>
                        <td>
                          <span className={`status-badge status-${ord.status}`}>
                            {ord.status}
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
                                <Check size={14} /> Approve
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
          )}
        </div>
      </main>
    </div>
  )
}
