import { useEffect, useState, type FormEvent } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Headphones,
  HelpCircle,
  Home,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  QrCode,
  RefreshCw,
  Save,
  ShieldCheck,
  Smartphone,
  User,
  Zap,
} from 'lucide-react'
import {
  getWhatsAppSupportUrl,
  INDIAN_NUMBERS,
  SUPPORT_WHATSAPP_DISPLAY,
  UPI_ID,
  UPI_MERCHANT_NAME,
  US_NUMBERS,
  type CountryCode,
  type VirtualNumberItem,
} from '../data/numbers'
import {
  isAdminUser,
  supabase,
  type NumberOrder,
  type UserProfile,
} from '../lib/supabase'
import {
  CountryFlagIcon,
  IndiaFlag,
  UsaFlag,
  WhatsAppIcon,
} from './BrandIcons'

type AppTab =
  | 'home'
  | 'buy'
  | 'details'
  | 'payment'
  | 'payment-success'
  | 'my-numbers'
  | 'payments'
  | 'profile'
  | 'help'

interface AppShellProps {
  user: SupabaseUser
  onOpenAdmin: () => void
}

const QR_SESSION_SECONDS = 5 * 60 // 5-minute live QR payment window

function formatLiveClock(date: Date): string {
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function AppShell({ user, onOpenAdmin }: AppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('home')
  const [countryTab, setCountryTab] = useState<CountryCode>('IN')
  const [selectedNumber, setSelectedNumber] =
    useState<VirtualNumberItem | null>(null)
  const [lastSubmittedOrder, setLastSubmittedOrder] =
    useState<NumberOrder | null>(null)
  const [numbersFilter, setNumbersFilter] = useState<'active' | 'other'>(
    'active'
  )

  // Live clock & QR payment countdown timer
  const [currentTime, setCurrentTime] = useState<string>(() =>
    formatLiveClock(new Date())
  )
  const [qrSecondsLeft, setQrSecondsLeft] =
    useState<number>(QR_SESSION_SECONDS)

  // Profile state
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileNotice, setProfileNotice] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  // Orders state
  const [orders, setOrders] = useState<NumberOrder[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)

  // QR-only payment form state
  const [utrNumber, setUtrNumber] = useState('')
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [copiedUpi, setCopiedUpi] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const qrImageUrl = `${import.meta.env.BASE_URL}payment-qr.jpg`
  const userIsAdmin = isAdminUser(user)

  // Live clock updater (every 1s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(formatLiveClock(new Date()))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // QR Payment countdown timer while on Payment screen
  useEffect(() => {
    if (activeTab !== 'payment') return
    const interval = window.setInterval(() => {
      setQrSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(interval)
  }, [activeTab])

  // Load profile & orders from Supabase
  useEffect(() => {
    let active = true

    Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ]).then(([{ data: prof }, { data: ord }]) => {
      if (!active) return

      if (prof) {
        setProfile(prof as UserProfile)
        setFullName(prof.full_name ?? '')
        setPhone(prof.phone ?? '')
      } else {
        setFullName(
          typeof user.user_metadata?.full_name === 'string'
            ? user.user_metadata.full_name
            : ''
        )
        setPhone(
          typeof user.user_metadata?.phone === 'string'
            ? user.user_metadata.phone
            : ''
        )
      }

      if (ord) {
        setOrders(ord as NumberOrder[])
      }
      setLoadingOrders(false)
    })

    return () => {
      active = false
    }
  }, [user])

  const openCountryList = (country: CountryCode) => {
    setCountryTab(country)
    setActiveTab('buy')
  }

  const openNumberDetails = (item: VirtualNumberItem) => {
    setSelectedNumber(item)
    setPaymentError(null)
    setUtrNumber('')
    setActiveTab('details')
  }

  const openPaymentScreen = () => {
    setPaymentError(null)
    setQrSecondsLeft(QR_SESSION_SECONDS)
    setActiveTab('payment')
  }

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID)
      setCopiedUpi(true)
      setTimeout(() => setCopiedUpi(false), 2000)
    } catch {
      setCopiedUpi(false)
    }
  }

  const handleSubmitPayment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedNumber) return
    setPaymentError(null)

    if (qrSecondsLeft <= 0) {
      setPaymentError(
        'QR payment timer expired. Click "Refresh Timer" before submitting your UTR.'
      )
      return
    }

    const cleanUtr = utrNumber.trim()
    if (cleanUtr.length < 6) {
      setPaymentError(
        'Please enter a valid UPI Transaction ID / UTR Number (minimum 6 characters).'
      )
      return
    }

    setSubmittingOrder(true)
    try {
      const { data, error } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          user_name: fullName || profile?.full_name || 'User',
          user_email: user.email ?? '',
          user_phone: phone || profile?.phone || '',
          virtual_number: selectedNumber.number,
          country: selectedNumber.country,
          price_display: selectedNumber.priceDisplay,
          amount_numeric: selectedNumber.amountNumeric,
          payment_method: 'UPI QR Code',
          utr_number: cleanUtr,
          status: 'pending',
        })
        .select('*')
        .single()

      if (error) {
        setPaymentError(error.message)
        return
      }

      const created = data as NumberOrder
      setLastSubmittedOrder(created)
      setOrders((prev) => [created, ...prev])
      setActiveTab('payment-success')
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : 'Unable to submit payment.'
      )
    } finally {
      setSubmittingOrder(false)
    }
  }

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setProfileNotice(null)

    const trimmedName = fullName.trim()
    const trimmedPhone = phone.trim()
    const digits = trimmedPhone.replace(/\D/g, '')

    if (!trimmedName) {
      setProfileNotice({ type: 'error', message: 'Full Name is required.' })
      return
    }
    if (!trimmedPhone || digits.length < 10) {
      setProfileNotice({
        type: 'error',
        message: 'A valid 10-digit Phone Number is required.',
      })
      return
    }

    setSavingProfile(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            full_name: trimmedName,
            email: user.email ?? '',
            phone: trimmedPhone,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single()

      if (error) {
        setProfileNotice({ type: 'error', message: error.message })
        return
      }

      setProfile(data as UserProfile)
      setProfileNotice({
        type: 'success',
        message: 'Profile updated successfully.',
      })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    await supabase.auth.signOut()
    setSigningOut(false)
  }

  const displayName = fullName || user.email?.split('@')[0] || 'User'
  const availableList = countryTab === 'IN' ? INDIAN_NUMBERS : US_NUMBERS
  const activeOrders = orders.filter((o) => o.status === 'active')
  const otherOrders = orders.filter((o) => o.status !== 'active')
  const qrProgressPct = Math.round((qrSecondsLeft / QR_SESSION_SECONDS) * 100)

  const getHeaderTitle = () => {
    switch (activeTab) {
      case 'home':
        return 'Virtual Number Dashboard'
      case 'buy':
        return countryTab === 'IN'
          ? 'Indian Numbers (₹150)'
          : 'US Numbers (₹250)'
      case 'details':
        return 'Number Details'
      case 'payment':
        return 'QR Code Payment'
      case 'payment-success':
        return 'Payment Submitted'
      case 'my-numbers':
        return 'My Numbers'
      case 'payments':
        return 'Payment History'
      case 'profile':
        return 'Account Profile'
      case 'help':
        return 'Help & WhatsApp Support'
    }
  }

  const showMobileBack =
    activeTab === 'buy' ||
    activeTab === 'details' ||
    activeTab === 'payment' ||
    activeTab === 'help'

  const handleBack = () => {
    if (activeTab === 'payment') {
      setActiveTab('details')
    } else if (activeTab === 'details') {
      setActiveTab('buy')
    } else {
      setActiveTab('home')
    }
  }

  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })

  const getExpiryLabel = (expiresAt: string | null) => {
    if (!expiresAt) return 'Valid 30 Days'
    return `Valid till ${new Date(expiresAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`
  }

  return (
    <div className="dashboard-layout">
      {/* PC Executive Dark Sidebar */}
      <aside className="pc-sidebar">
        <div>
          <div className="sidebar-brand">
            <span className="sidebar-brand-icon">
              <Phone size={18} />
            </span>
            <div>
              <span className="sidebar-brand-name">Virtual Number</span>
              <span className="sidebar-brand-sub">WhatsApp &amp; OTP</span>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Main navigation">
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'home' ? 'active' : ''}`}
              onClick={() => setActiveTab('home')}
            >
              <Home size={18} />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'buy' || activeTab === 'details' || activeTab === 'payment' ? 'active' : ''}`}
              onClick={() => setActiveTab('buy')}
            >
              <Smartphone size={18} />
              <span>Buy Number</span>
            </button>
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'my-numbers' ? 'active' : ''}`}
              onClick={() => setActiveTab('my-numbers')}
            >
              <Phone size={18} />
              <span>My Numbers</span>
              {activeOrders.length > 0 && (
                <span className="sidebar-badge">{activeOrders.length}</span>
              )}
            </button>
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'payments' ? 'active' : ''}`}
              onClick={() => setActiveTab('payments')}
            >
              <CreditCard size={18} />
              <span>Payments</span>
            </button>
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <User size={18} />
              <span>Profile</span>
            </button>
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'help' ? 'active' : ''}`}
              onClick={() => setActiveTab('help')}
            >
              <HelpCircle size={18} />
              <span>Help &amp; Support</span>
            </button>

            <a
              href={getWhatsAppSupportUrl()}
              target="_blank"
              rel="noreferrer"
              className="sidebar-link wa-sidebar-link"
            >
              <WhatsAppIcon size={18} />
              <span>WhatsApp Help</span>
            </a>

            {userIsAdmin && (
              <button
                type="button"
                className="sidebar-link admin-shortcut"
                onClick={onOpenAdmin}
              >
                <ShieldCheck size={18} />
                <span>Admin Panel</span>
              </button>
            )}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-link logout-link"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={18} />
            <span>{signingOut ? 'Logging out...' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="main-area">
        {/* Mobile Header */}
        <header className="mobile-header">
          <div className="mobile-header-left">
            {showMobileBack ? (
              <button
                type="button"
                className="mobile-icon-btn"
                onClick={handleBack}
                aria-label="Go back"
              >
                <ArrowLeft size={19} />
              </button>
            ) : (
              <span className="mobile-brand-dot">
                <Phone size={15} />
              </span>
            )}
            <div>
              <span className="mobile-header-title">
                {activeTab === 'home' ? 'Virtual Number' : getHeaderTitle()}
              </span>
              <span className="mobile-header-clock">
                <Clock size={11} /> {currentTime}
              </span>
            </div>
          </div>

          <div className="mobile-header-right">
            {userIsAdmin && (
              <button
                type="button"
                className="mobile-admin-pill"
                onClick={onOpenAdmin}
              >
                Admin
              </button>
            )}
            <a
              href={getWhatsAppSupportUrl()}
              target="_blank"
              rel="noreferrer"
              className="mobile-icon-btn"
              aria-label="WhatsApp Support"
            >
              <WhatsAppIcon size={19} />
            </a>
            <button
              type="button"
              className="mobile-icon-btn"
              onClick={() => setActiveTab('profile')}
              aria-label="Profile"
            >
              <User size={19} />
            </button>
          </div>
        </header>

        {/* PC Top Bar with Live Clock */}
        <header className="pc-topbar">
          <div className="pc-topbar-left">
            {showMobileBack && (
              <button
                type="button"
                className="pc-back-btn"
                onClick={handleBack}
              >
                <ArrowLeft size={15} />
                <span>Back</span>
              </button>
            )}
            <h1 className="pc-page-title">{getHeaderTitle()}</h1>
          </div>

          <div className="pc-topbar-right">
            <span className="live-clock-pill" aria-label="Current live time">
              <Clock size={14} />
              <span>{currentTime}</span>
            </span>

            <a
              href={getWhatsAppSupportUrl()}
              target="_blank"
              rel="noreferrer"
              className="pc-wa-btn"
              title="Chat on WhatsApp"
            >
              <WhatsAppIcon size={17} />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              className="pc-user-pill"
              onClick={() => setActiveTab('profile')}
            >
              <span className="user-avatar-sm">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="pc-user-name">{displayName}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="main-content">
          {/* HOME VIEW */}
          {activeTab === 'home' && (
            <div className="content-stack">
              {/* Executive Overview Hero Banner */}
              <div className="pro-hero-banner">
                <div className="pro-hero-text">
                  <span className="pro-hero-chip">
                    <WhatsAppIcon size={14} /> WhatsApp, Calls &amp; OTP Ready
                  </span>
                  <h2>Your Privacy, Our Priority</h2>
                  <p>
                    Choose an Indian (₹150) or US (₹250) virtual number with
                    30-day validity and instant UPI QR activation.
                  </p>
                </div>
                <div className="pro-hero-stats">
                  <div className="hero-stat-pill">
                    <span>Active</span>
                    <strong>{activeOrders.length}</strong>
                  </div>
                  <div className="hero-stat-pill">
                    <span>Total Orders</span>
                    <strong>{orders.length}</strong>
                  </div>
                </div>
              </div>

              {/* Country Pricing Cards (Both in Indian Rupees!) */}
              <div className="country-cards-grid">
                <div className="country-card">
                  <div className="country-card-header">
                    <div className="country-card-top">
                      <span className="flag-box">
                        <IndiaFlag size={34} />
                      </span>
                      <div>
                        <h3>Indian Number</h3>
                        <p className="country-price">
                          <strong>₹150</strong> <span>/ 30 Days</span>
                        </p>
                      </div>
                    </div>
                    <span className="wa-compat-badge">
                      <WhatsAppIcon size={14} /> WhatsApp
                    </span>
                  </div>
                  <p className="country-desc">
                    +91 dedicated number for WhatsApp, Calls, SMS &amp; OTP.
                  </p>
                  <button
                    type="button"
                    className="vn-primary-btn"
                    onClick={() => openCountryList('IN')}
                  >
                    Browse Indian Numbers
                  </button>
                </div>

                <div className="country-card featured-country">
                  <div className="country-card-header">
                    <div className="country-card-top">
                      <span className="flag-box">
                        <UsaFlag size={34} />
                      </span>
                      <div>
                        <h3>US Number</h3>
                        <p className="country-price">
                          <strong>₹250</strong> <span>/ 30 Days</span>
                        </p>
                      </div>
                    </div>
                    <span className="wa-compat-badge">
                      <WhatsAppIcon size={14} /> WhatsApp
                    </span>
                  </div>
                  <p className="country-desc">
                    +1 premium USA number in Indian Rupees — WhatsApp &amp; OTP
                    ready.
                  </p>
                  <button
                    type="button"
                    className="vn-primary-btn"
                    onClick={() => openCountryList('US')}
                  >
                    Browse US Numbers
                  </button>
                </div>
              </div>

              {/* Why Choose Us */}
              <section className="why-choose-section">
                <div className="why-grid">
                  <div className="why-card">
                    <WhatsAppIcon size={22} />
                    <div>
                      <strong>WhatsApp Verified</strong>
                      <span>Personal &amp; Business</span>
                    </div>
                  </div>
                  <div className="why-card">
                    <ShieldCheck size={22} className="why-icon" />
                    <div>
                      <strong>100% Secure</strong>
                      <span>Private virtual line</span>
                    </div>
                  </div>
                  <div className="why-card">
                    <Zap size={22} className="why-icon" />
                    <div>
                      <strong>Fast Activation</strong>
                      <span>QR Code UPI pay</span>
                    </div>
                  </div>
                  <div className="why-card">
                    <Headphones size={22} className="why-icon" />
                    <div>
                      <strong>24/7 Support</strong>
                      <span>Direct WhatsApp help</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Available Numbers Section */}
              <section className="available-section">
                <div className="available-header">
                  <div>
                    <h3 className="section-label">Available Virtual Numbers</h3>
                    <p className="section-sub">
                      Select any number below to view features and pay via QR
                      code.
                    </p>
                  </div>
                  <div className="country-switch">
                    <button
                      type="button"
                      className={`country-tab-btn ${countryTab === 'IN' ? 'active' : ''}`}
                      onClick={() => setCountryTab('IN')}
                    >
                      <IndiaFlag size={18} /> Indian (₹150)
                    </button>
                    <button
                      type="button"
                      className={`country-tab-btn ${countryTab === 'US' ? 'active' : ''}`}
                      onClick={() => setCountryTab('US')}
                    >
                      <UsaFlag size={18} /> US (₹250)
                    </button>
                  </div>
                </div>

                <div className="numbers-grid">
                  {availableList.map((item) => (
                    <div key={item.id} className="number-card">
                      <div className="number-card-info">
                        <CountryFlagIcon country={item.country} size={30} />
                        <div>
                          <div className="number-text">{item.number}</div>
                          <div className="number-meta-row">
                            <span className="number-price-tag">
                              {item.priceDisplay}
                            </span>
                            <span className="wa-inline-tag">
                              <WhatsAppIcon size={13} /> WhatsApp
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="select-btn"
                        onClick={() => openNumberDetails(item)}
                      >
                        Select
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* BUY NUMBER LIST VIEW */}
          {activeTab === 'buy' && (
            <div className="content-stack">
              <div className="buy-banner-bar">
                <div className="country-switch">
                  <button
                    type="button"
                    className={`country-tab-btn ${countryTab === 'IN' ? 'active' : ''}`}
                    onClick={() => setCountryTab('IN')}
                  >
                    <IndiaFlag size={18} /> Indian Numbers (₹150)
                  </button>
                  <button
                    type="button"
                    className={`country-tab-btn ${countryTab === 'US' ? 'active' : ''}`}
                    onClick={() => setCountryTab('US')}
                  >
                    <UsaFlag size={18} /> US Numbers (₹250)
                  </button>
                </div>
                <span className="price-chip">
                  {countryTab === 'IN' ? '₹150 / Number' : '₹250 / Number'}
                </span>
              </div>

              <div className="numbers-grid">
                {availableList.map((item) => (
                  <div key={item.id} className="number-card">
                    <div className="number-card-info">
                      <CountryFlagIcon country={item.country} size={30} />
                      <div>
                        <div className="number-text">{item.number}</div>
                        <div className="number-meta-row">
                          <span className="number-price-tag">
                            {item.priceDisplay}
                          </span>
                          <span className="wa-inline-tag">
                            <WhatsAppIcon size={13} /> WhatsApp
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="select-btn"
                      onClick={() => openNumberDetails(item)}
                    >
                      Select
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NUMBER DETAILS VIEW */}
          {activeTab === 'details' && selectedNumber && (
            <div className="narrow-panel">
              <div className="detail-card">
                <div className="detail-number-header">
                  <span className="flag-box">
                    <CountryFlagIcon
                      country={selectedNumber.country}
                      size={38}
                    />
                  </span>
                  <div>
                    <h2 className="detail-number">{selectedNumber.number}</h2>
                    <p className="detail-country">
                      {selectedNumber.countryLabel} • Instant QR Activation
                    </p>
                  </div>
                </div>

                <div className="detail-price-box">
                  <div>
                    <span className="detail-price-value">
                      {selectedNumber.priceDisplay}
                    </span>
                    <span className="detail-price-term">
                      {' '}
                      INR / 30 Days Validity
                    </span>
                  </div>
                  <span className="wa-compat-badge">
                    <WhatsAppIcon size={15} /> WhatsApp Ready
                  </span>
                </div>

                <div className="features-box">
                  <h3>Included Features</h3>
                  <ul className="features-list">
                    <li>
                      <WhatsAppIcon size={18} />
                      <span>WhatsApp &amp; WhatsApp Business Ready</span>
                    </li>
                    <li>
                      <CheckCircle2 size={18} className="green-check" />
                      <span>Receive Incoming Calls</span>
                    </li>
                    <li>
                      <CheckCircle2 size={18} className="green-check" />
                      <span>Receive SMS &amp; Verification OTPs</span>
                    </li>
                    <li>
                      <CheckCircle2 size={18} className="green-check" />
                      <span>Full 30 Days Validity</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  className="vn-primary-btn full-width-btn"
                  onClick={openPaymentScreen}
                >
                  <QrCode size={18} />
                  <span>Proceed to QR Payment ({selectedNumber.priceDisplay})</span>
                </button>
              </div>
            </div>
          )}

          {/* QR-ONLY PAYMENT VIEW WITH LIVE COUNTDOWN TIMER */}
          {activeTab === 'payment' && selectedNumber && (
            <div className="payment-grid">
              <div className="detail-card">
                {/* Selected Number & Price Strip */}
                <div className="payment-summary-strip">
                  <div className="number-card-info">
                    <CountryFlagIcon
                      country={selectedNumber.country}
                      size={30}
                    />
                    <div>
                      <div className="number-text">{selectedNumber.number}</div>
                      <div className="number-sub">
                        {selectedNumber.countryLabel} • WhatsApp Ready
                      </div>
                    </div>
                  </div>
                  <div className="payment-amount-tag">
                    {selectedNumber.priceDisplay}
                  </div>
                </div>

                {/* Live Countdown Timer Banner */}
                <div
                  className={`qr-timer-box ${qrSecondsLeft <= 60 ? 'urgent' : ''}`}
                >
                  <div className="qr-timer-top">
                    <span className="qr-timer-label">
                      <Clock size={16} />
                      {qrSecondsLeft > 0
                        ? 'QR Payment Time Remaining'
                        : 'QR Session Expired'}
                    </span>
                    <strong className="qr-timer-clock">
                      {formatCountdown(qrSecondsLeft)}
                    </strong>
                  </div>
                  <div className="qr-progress-track">
                    <div
                      className="qr-progress-fill"
                      style={{ width: `${qrProgressPct}%` }}
                    />
                  </div>
                  <div className="qr-timer-meta">
                    <span>Current Time: {currentTime}</span>
                    {qrSecondsLeft === 0 && (
                      <button
                        type="button"
                        className="reset-timer-btn"
                        onClick={() => setQrSecondsLeft(QR_SESSION_SECONDS)}
                      >
                        <RefreshCw size={13} /> Refresh Timer
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="payment-section-title">
                  <QrCode size={18} /> Scan QR Code Only (UPI Payment)
                </h3>

                <div className="qr-container">
                  <img
                    src={qrImageUrl}
                    alt={`Paytm UPI QR Code for ${UPI_MERCHANT_NAME} (${UPI_ID})`}
                    className="qr-image"
                  />
                  <div className="upi-id-row">
                    <div>
                      <span className="upi-label">
                        Verified Merchant: {UPI_MERCHANT_NAME}
                      </span>
                      <strong className="upi-value">{UPI_ID}</strong>
                    </div>
                    <button
                      type="button"
                      className="copy-upi-btn"
                      onClick={handleCopyUpi}
                    >
                      {copiedUpi ? <Check size={15} /> : <Copy size={15} />}
                      <span>{copiedUpi ? 'Copied' : 'Copy UPI'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="detail-card">
                <div className="qr-only-badge">
                  <QrCode size={15} /> Payment Mode: QR Code Only
                </div>
                <h3 className="payment-section-title">
                  Verify Your QR Payment
                </h3>
                <p className="payment-help-text">
                  1. Scan the QR code using Paytm, PhonePe, Google Pay, or BHIM
                  and pay exactly <strong>{selectedNumber.priceDisplay}</strong>
                  .<br />
                  2. Enter your <strong>12-digit UTR / Transaction ID</strong>{' '}
                  below before the timer ends.
                </p>

                {paymentError && (
                  <div className="vn-alert vn-alert-error" role="alert">
                    <AlertCircle size={18} className="vn-alert-icon" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <form className="vn-form" onSubmit={handleSubmitPayment}>
                  <div className="vn-field">
                    <label htmlFor="utr-input">
                      UTR / UPI Reference ID <span className="req-star">*</span>
                    </label>
                    <div className="vn-input-box">
                      <CreditCard size={17} className="vn-input-icon" />
                      <input
                        id="utr-input"
                        type="text"
                        placeholder="Enter 12-digit UTR number"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        required
                        disabled={submittingOrder || qrSecondsLeft === 0}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="vn-primary-btn full-width-btn"
                    disabled={submittingOrder || qrSecondsLeft === 0}
                  >
                    {submittingOrder ? (
                      <>
                        <Loader2 size={18} className="spin" />
                        <span>Submitting Payment...</span>
                      </>
                    ) : (
                      <span>Confirm QR Payment ({selectedNumber.priceDisplay})</span>
                    )}
                  </button>
                </form>

                <div className="payment-help-footer">
                  <a
                    href={getWhatsAppSupportUrl(
                      `Hello! I am paying ${selectedNumber.priceDisplay} via QR for ${selectedNumber.number}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="wa-help-inline"
                  >
                    <WhatsAppIcon size={17} />
                    <span>Need help? Chat on WhatsApp</span>
                  </a>
                  <p className="secure-footnote">
                    <Lock size={13} /> Encrypted &amp; verified by Admin
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PAYMENT SUBMITTED / SUCCESS VIEW */}
          {activeTab === 'payment-success' && lastSubmittedOrder && (
            <div className="narrow-panel">
              <div className="detail-card success-card">
                <div className="success-circle">
                  <Check size={36} />
                </div>
                <h2>QR Payment Submitted!</h2>
                <p className="success-subtitle">
                  Your UTR <strong>{lastSubmittedOrder.utr_number}</strong> was
                  recorded at{' '}
                  <strong>{formatDateTime(lastSubmittedOrder.created_at)}</strong>
                  . Admin will verify and activate your virtual number shortly.
                </p>

                <div className="success-number-box">
                  <CountryFlagIcon
                    country={lastSubmittedOrder.country}
                    size={32}
                  />
                  <div>
                    <div className="number-text">
                      {lastSubmittedOrder.virtual_number}
                    </div>
                    <div className="number-sub">
                      {lastSubmittedOrder.price_display} • Pending Verification
                    </div>
                  </div>
                </div>

                <div className="success-actions">
                  <a
                    href={getWhatsAppSupportUrl(
                      `Hello! I paid ${lastSubmittedOrder.price_display} via QR for ${lastSubmittedOrder.virtual_number}. UTR: ${lastSubmittedOrder.utr_number}`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-wa-full"
                  >
                    <WhatsAppIcon size={18} />
                    <span>Send UTR on WhatsApp for Fast Approval</span>
                  </a>
                  <button
                    type="button"
                    className="vn-primary-btn full-width-btn"
                    onClick={() => {
                      setNumbersFilter('other')
                      setActiveTab('my-numbers')
                    }}
                  >
                    View My Numbers
                  </button>
                  <button
                    type="button"
                    className="btn-outline-full"
                    onClick={() => setActiveTab('home')}
                  >
                    Back to Dashboard
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MY NUMBERS VIEW */}
          {activeTab === 'my-numbers' && (
            <div className="content-stack">
              <div className="segmented-tabs compact-tabs">
                <button
                  type="button"
                  className={`segmented-tab ${numbersFilter === 'active' ? 'active' : ''}`}
                  onClick={() => setNumbersFilter('active')}
                >
                  Active ({activeOrders.length})
                </button>
                <button
                  type="button"
                  className={`segmented-tab ${numbersFilter === 'other' ? 'active' : ''}`}
                  onClick={() => setNumbersFilter('other')}
                >
                  Pending / History ({otherOrders.length})
                </button>
              </div>

              {loadingOrders ? (
                <div className="empty-state-card">
                  <Loader2 size={24} className="spin" />
                  <p>Loading your numbers...</p>
                </div>
              ) : (numbersFilter === 'active' ? activeOrders : otherOrders)
                  .length === 0 ? (
                <div className="empty-state-card">
                  <Phone size={32} className="empty-icon" />
                  <h3>
                    {numbersFilter === 'active'
                      ? 'No Active Numbers Yet'
                      : 'No Pending or Expired Numbers'}
                  </h3>
                  <p>
                    Select an Indian (₹150) or US (₹250) WhatsApp-ready number
                    to get started.
                  </p>
                  <button
                    type="button"
                    className="vn-primary-btn"
                    onClick={() => setActiveTab('buy')}
                  >
                    Browse Numbers
                  </button>
                </div>
              ) : (
                <div className="numbers-grid">
                  {(numbersFilter === 'active'
                    ? activeOrders
                    : otherOrders
                  ).map((ord) => (
                    <div key={ord.id} className="my-number-card">
                      <div className="number-card-info">
                        <CountryFlagIcon country={ord.country} size={30} />
                        <div>
                          <div className="number-text">
                            {ord.virtual_number}
                          </div>
                          <div className="number-sub">
                            {ord.price_display} • UTR: {ord.utr_number}
                          </div>
                          <div className="order-time-sub">
                            <Clock size={12} /> {formatDateTime(ord.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="my-number-meta">
                        <span className={`status-badge status-${ord.status}`}>
                          {ord.status === 'active'
                            ? 'Active'
                            : ord.status === 'pending'
                              ? 'Pending'
                              : ord.status === 'rejected'
                                ? 'Rejected'
                                : 'Expired'}
                        </span>
                        <span className="expiry-text">
                          {ord.status === 'active'
                            ? getExpiryLabel(ord.expires_at)
                            : 'QR Payment'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS HISTORY VIEW */}
          {activeTab === 'payments' && (
            <div className="content-stack">
              {loadingOrders ? (
                <div className="empty-state-card">
                  <Loader2 size={24} className="spin" />
                  <p>Loading payment history...</p>
                </div>
              ) : orders.length === 0 ? (
                <div className="empty-state-card">
                  <CreditCard size={32} className="empty-icon" />
                  <h3>No Payments Yet</h3>
                  <p>
                    Your QR code payment receipts and timestamps will appear
                    here.
                  </p>
                </div>
              ) : (
                <div className="detail-card table-card">
                  <div className="table-scroll">
                    <table className="vn-table">
                      <thead>
                        <tr>
                          <th>Virtual Number</th>
                          <th>Amount</th>
                          <th>UTR / Ref ID</th>
                          <th>Status</th>
                          <th>Date &amp; Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((ord) => (
                          <tr key={ord.id}>
                            <td>
                              <div className="table-number-cell">
                                <CountryFlagIcon
                                  country={ord.country}
                                  size={22}
                                />
                                <strong>{ord.virtual_number}</strong>
                              </div>
                            </td>
                            <td>
                              <strong>{ord.price_display}</strong>
                            </td>
                            <td>
                              <code>{ord.utr_number}</code>
                            </td>
                            <td>
                              <span
                                className={`status-badge status-${ord.status}`}
                              >
                                {ord.status}
                              </span>
                            </td>
                            <td>{formatDateTime(ord.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PROFILE VIEW */}
          {activeTab === 'profile' && (
            <div className="narrow-panel">
              <div className="detail-card">
                <div className="profile-header-box">
                  <div className="profile-avatar-lg">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="profile-name">{displayName}</h2>
                    <p className="profile-email">{user.email}</p>
                    <span className="profile-phone-pill">
                      <WhatsAppIcon size={13} /> {phone || 'Phone required'}
                    </span>
                  </div>
                </div>

                {profileNotice && (
                  <div
                    className={`vn-alert ${profileNotice.type === 'error' ? 'vn-alert-error' : 'vn-alert-success'}`}
                  >
                    {profileNotice.type === 'error' ? (
                      <AlertCircle size={18} className="vn-alert-icon" />
                    ) : (
                      <CheckCircle2 size={18} className="vn-alert-icon" />
                    )}
                    <span>{profileNotice.message}</span>
                  </div>
                )}

                <form className="vn-form" onSubmit={handleSaveProfile}>
                  <div className="vn-field">
                    <label htmlFor="prof-name">
                      Full Name <span className="req-star">*</span>
                    </label>
                    <div className="vn-input-box">
                      <User size={17} className="vn-input-icon" />
                      <input
                        id="prof-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        disabled={savingProfile}
                      />
                    </div>
                  </div>

                  <div className="vn-field">
                    <label htmlFor="prof-phone">
                      Phone / WhatsApp Number <span className="req-star">*</span>
                    </label>
                    <div className="vn-input-box">
                      <Phone size={17} className="vn-input-icon" />
                      <input
                        id="prof-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        required
                        disabled={savingProfile}
                      />
                    </div>
                  </div>

                  <div className="vn-field">
                    <label htmlFor="prof-email">Email Address</label>
                    <div className="vn-input-box">
                      <Mail size={17} className="vn-input-icon" />
                      <input
                        id="prof-email"
                        type="email"
                        value={user.email ?? ''}
                        disabled
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="vn-primary-btn full-width-btn"
                    disabled={savingProfile}
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 size={16} className="spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>Save Profile</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="profile-menu-list">
                  <button
                    type="button"
                    className="profile-menu-item"
                    onClick={() => setActiveTab('my-numbers')}
                  >
                    <span>
                      <Phone size={17} /> My Numbers
                    </span>
                    <ChevronRight size={17} />
                  </button>
                  <button
                    type="button"
                    className="profile-menu-item"
                    onClick={() => setActiveTab('payments')}
                  >
                    <span>
                      <CreditCard size={17} /> Payment History
                    </span>
                    <ChevronRight size={17} />
                  </button>
                  <a
                    href={getWhatsAppSupportUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="profile-menu-item wa-menu-item"
                  >
                    <span>
                      <WhatsAppIcon size={17} /> WhatsApp Support (
                      {SUPPORT_WHATSAPP_DISPLAY})
                    </span>
                    <ChevronRight size={17} />
                  </a>
                  <button
                    type="button"
                    className="profile-menu-item danger"
                    onClick={handleSignOut}
                    disabled={signingOut}
                  >
                    <span>
                      <LogOut size={17} /> Logout
                    </span>
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* HELP & SUPPORT VIEW */}
          {activeTab === 'help' && (
            <div className="narrow-panel">
              <div className="detail-card">
                <h2 className="section-label">Help &amp; WhatsApp Support</h2>
                <div className="faq-list">
                  <div className="faq-item">
                    <h4>
                      <WhatsAppIcon size={17} /> Direct WhatsApp Support
                    </h4>
                    <p>
                      Need quick activation or help with your order? Message us
                      directly on WhatsApp at{' '}
                      <strong>{SUPPORT_WHATSAPP_DISPLAY}</strong>.
                    </p>
                    <a
                      href={getWhatsAppSupportUrl()}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-wa-full"
                      style={{ marginTop: 12 }}
                    >
                      <WhatsAppIcon size={18} />
                      <span>Chat on WhatsApp</span>
                    </a>
                  </div>
                  <div className="faq-item">
                    <h4>
                      <QrCode size={16} /> QR Code Only Payment
                    </h4>
                    <p>
                      Pay via QR code only to <strong>{UPI_MERCHANT_NAME}</strong>{' '}
                      (<code>{UPI_ID}</code>): ₹150 for Indian Numbers, ₹250 for
                      US Numbers.
                    </p>
                  </div>
                  <div className="faq-item">
                    <h4>
                      <Clock size={16} /> Activation Time
                    </h4>
                    <p>
                      Once you submit your UTR ID within the 5-minute QR window,
                      your number is verified and activated promptly.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Floating WhatsApp Support Button */}
        <a
          href={getWhatsAppSupportUrl()}
          target="_blank"
          rel="noreferrer"
          className="floating-wa-btn"
          aria-label="Chat on WhatsApp Support"
          title="WhatsApp Support"
        >
          <WhatsAppIcon size={26} />
        </a>

        {/* Mobile Bottom Navigation */}
        <nav className="mobile-bottom-nav" aria-label="Bottom navigation">
          <button
            type="button"
            className={`bottom-nav-item ${activeTab === 'home' || activeTab === 'buy' || activeTab === 'details' || activeTab === 'payment' ? 'active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            <Home size={20} />
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`bottom-nav-item ${activeTab === 'my-numbers' ? 'active' : ''}`}
            onClick={() => setActiveTab('my-numbers')}
          >
            <Phone size={20} />
            <span>My Numbers</span>
          </button>
          <button
            type="button"
            className={`bottom-nav-item ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            <CreditCard size={20} />
            <span>Payments</span>
          </button>
          <button
            type="button"
            className={`bottom-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <User size={20} />
            <span>Profile</span>
          </button>
        </nav>
      </div>
    </div>
  )
}
