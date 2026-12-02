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
  Save,
  ShieldCheck,
  Smartphone,
  User,
  Zap,
} from 'lucide-react'
import {
  INDIAN_NUMBERS,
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

  // Payment form state
  const [paymentMethod, setPaymentMethod] = useState('UPI QR (Paytm / GPay / PhonePe)')
  const [utrNumber, setUtrNumber] = useState('')
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [copiedUpi, setCopiedUpi] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const qrImageUrl = `${import.meta.env.BASE_URL}payment-qr.jpg`
  const userIsAdmin = isAdminUser(user)

  useEffect(() => {
    let active = true

    Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle(),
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

    const cleanUtr = utrNumber.trim()
    if (cleanUtr.length < 6) {
      setPaymentError(
        'Please enter a valid UPI Transaction ID / UTR Number (at least 6 characters) after completing payment.'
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
          payment_method: paymentMethod,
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
        message: 'Profile saved to Supabase successfully.',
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

  const getHeaderTitle = () => {
    switch (activeTab) {
      case 'home':
        return 'Select Your Number'
      case 'buy':
        return countryTab === 'IN' ? 'Indian Numbers' : 'US Numbers'
      case 'details':
        return 'Number Details'
      case 'payment':
        return 'Payment'
      case 'payment-success':
        return 'Payment Submitted'
      case 'my-numbers':
        return 'My Numbers'
      case 'payments':
        return 'Payments'
      case 'profile':
        return 'Profile'
      case 'help':
        return 'Help & Support'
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

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

  const getExpiryLabel = (expiresAt: string | null) => {
    if (!expiresAt) return 'Valid 30 Days'
    return `Valid till ${formatDate(expiresAt)}`
  }

  return (
    <div className="dashboard-layout">
      {/* PC Dark Navy Sidebar (matches desktop mockup) */}
      <aside className="pc-sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-brand-icon">
            <Phone size={18} />
          </span>
          <span className="sidebar-brand-name">Virtual Number</span>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <button
            type="button"
            className={`sidebar-link ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            <Home size={18} />
            <span>Home</span>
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
        {/* Mobile Royal Blue Header */}
        <header className="mobile-header">
          <div className="mobile-header-left">
            {showMobileBack ? (
              <button
                type="button"
                className="mobile-icon-btn"
                onClick={handleBack}
                aria-label="Go back"
              >
                <ArrowLeft size={20} />
              </button>
            ) : (
              <span className="mobile-brand-dot">
                <Phone size={16} />
              </span>
            )}
            <span className="mobile-header-title">
              {activeTab === 'home' ? 'Virtual Number' : getHeaderTitle()}
            </span>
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
            <button
              type="button"
              className="mobile-icon-btn"
              onClick={() => setActiveTab('profile')}
              aria-label="Profile"
            >
              <User size={20} />
            </button>
          </div>
        </header>

        {/* PC Top Bar */}
        <header className="pc-topbar">
          <div className="pc-topbar-left">
            {showMobileBack && (
              <button
                type="button"
                className="pc-back-btn"
                onClick={handleBack}
              >
                <ArrowLeft size={16} />
                <span>Back</span>
              </button>
            )}
            <h1 className="pc-page-title">{getHeaderTitle()}</h1>
          </div>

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
        </header>

        {/* Scrollable Content */}
        <main className="main-content">
          {/* HOME VIEW */}
          {activeTab === 'home' && (
            <div className="content-stack">
              {/* Mobile Privacy Banner */}
              <div className="privacy-banner">
                <div className="privacy-banner-text">
                  <h2>Your Privacy Our Priority</h2>
                  <p>Get a virtual number and stay connected worldwide.</p>
                </div>
                <div className="privacy-banner-icon" aria-hidden="true">
                  <ShieldCheck size={34} />
                </div>
              </div>

              {/* Country Pricing Cards (matches both Mobile & PC mockup) */}
              <div className="country-cards-grid">
                <div className="country-card">
                  <div className="country-card-top">
                    <span className="country-flag" role="img" aria-label="India">
                      🇮🇳
                    </span>
                    <div>
                      <h3>Indian Number</h3>
                      <p className="country-price">
                        <strong>₹150</strong> <span>/ Number</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="vn-primary-btn"
                    onClick={() => openCountryList('IN')}
                  >
                    Buy Now
                  </button>
                </div>

                <div className="country-card">
                  <div className="country-card-top">
                    <span className="country-flag" role="img" aria-label="USA">
                      🇺🇸
                    </span>
                    <div>
                      <h3>US Number</h3>
                      <p className="country-price">
                        <strong>$250</strong> <span>/ Number</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="vn-primary-btn"
                    onClick={() => openCountryList('US')}
                  >
                    Buy Now
                  </button>
                </div>
              </div>

              {/* Why Choose Us */}
              <section className="why-choose-section">
                <h3 className="section-label">Why Choose Us?</h3>
                <div className="why-grid">
                  <div className="why-card">
                    <ShieldCheck size={22} className="why-icon" />
                    <span>100% Secure</span>
                  </div>
                  <div className="why-card">
                    <Zap size={22} className="why-icon" />
                    <span>Instant Delivery</span>
                  </div>
                  <div className="why-card">
                    <Headphones size={22} className="why-icon" />
                    <span>24/7 Support</span>
                  </div>
                </div>
              </section>

              {/* Available Numbers Section */}
              <section className="available-section">
                <div className="available-header">
                  <h3 className="section-label">Available Numbers</h3>
                  <div className="country-switch">
                    <button
                      type="button"
                      className={`country-tab-btn ${countryTab === 'IN' ? 'active' : ''}`}
                      onClick={() => setCountryTab('IN')}
                    >
                      🇮🇳 Indian Numbers
                    </button>
                    <button
                      type="button"
                      className={`country-tab-btn ${countryTab === 'US' ? 'active' : ''}`}
                      onClick={() => setCountryTab('US')}
                    >
                      🇺🇸 US Numbers
                    </button>
                  </div>
                </div>

                <div className="numbers-grid">
                  {availableList.map((item) => (
                    <div key={item.id} className="number-card">
                      <div className="number-card-info">
                        <span className="number-flag">{item.flag}</span>
                        <div>
                          <div className="number-text">{item.number}</div>
                          <div className="number-sub">
                            {item.priceDisplay} / 30 Days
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
                    🇮🇳 Indian Numbers (₹150)
                  </button>
                  <button
                    type="button"
                    className={`country-tab-btn ${countryTab === 'US' ? 'active' : ''}`}
                    onClick={() => setCountryTab('US')}
                  >
                    🇺🇸 US Numbers ($250)
                  </button>
                </div>
                <span className="price-chip">
                  {countryTab === 'IN' ? '₹150 / Number' : '$250 / Number'}
                </span>
              </div>

              <div className="numbers-grid">
                {availableList.map((item) => (
                  <div key={item.id} className="number-card">
                    <div className="number-card-info">
                      <span className="number-flag">{item.flag}</span>
                      <div>
                        <div className="number-text">{item.number}</div>
                        <div className="number-sub">{item.countryLabel}</div>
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
                  <span className="detail-flag">{selectedNumber.flag}</span>
                  <div>
                    <h2 className="detail-number">{selectedNumber.number}</h2>
                    <p className="detail-country">
                      {selectedNumber.countryLabel}
                    </p>
                  </div>
                </div>

                <div className="detail-price-box">
                  <span className="detail-price-value">
                    {selectedNumber.priceDisplay}
                  </span>
                  <span className="detail-price-term">/ 30 Days Validity</span>
                </div>

                <div className="features-box">
                  <h3>Features</h3>
                  <ul className="features-list">
                    <li>
                      <CheckCircle2 size={18} className="green-check" />
                      <span>Receive Calls</span>
                    </li>
                    <li>
                      <CheckCircle2 size={18} className="green-check" />
                      <span>Receive SMS</span>
                    </li>
                    <li>
                      <CheckCircle2 size={18} className="green-check" />
                      <span>Receive OTP</span>
                    </li>
                    <li>
                      <CheckCircle2 size={18} className="green-check" />
                      <span>Valid for 30 Days</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  className="vn-primary-btn full-width-btn"
                  onClick={() => setActiveTab('payment')}
                >
                  Proceed to Payment
                </button>
              </div>
            </div>
          )}

          {/* PAYMENT VIEW WITH PAYTM UPI QR CODE */}
          {activeTab === 'payment' && selectedNumber && (
            <div className="payment-grid">
              <div className="detail-card">
                <div className="payment-summary-strip">
                  <div className="number-card-info">
                    <span className="number-flag">{selectedNumber.flag}</span>
                    <div>
                      <div className="number-text">{selectedNumber.number}</div>
                      <div className="number-sub">
                        {selectedNumber.countryLabel}
                      </div>
                    </div>
                  </div>
                  <div className="payment-amount-tag">
                    {selectedNumber.priceDisplay}
                  </div>
                </div>

                <h3 className="payment-section-title">
                  <QrCode size={18} /> Scan &amp; Pay via Paytm / UPI QR
                </h3>

                <div className="qr-container">
                  <img
                    src={qrImageUrl}
                    alt={`Paytm UPI QR Code for ${UPI_MERCHANT_NAME} (${UPI_ID})`}
                    className="qr-image"
                  />
                  <div className="upi-id-row">
                    <div>
                      <span className="upi-label">UPI ID ({UPI_MERCHANT_NAME})</span>
                      <strong className="upi-value">{UPI_ID}</strong>
                    </div>
                    <button
                      type="button"
                      className="copy-upi-btn"
                      onClick={handleCopyUpi}
                    >
                      {copiedUpi ? <Check size={15} /> : <Copy size={15} />}
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <a
                    className="upi-app-link"
                    href={`upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_MERCHANT_NAME)}&am=${selectedNumber.upiAmountInr}&cu=INR&tn=${encodeURIComponent('Virtual Number ' + selectedNumber.number)}`}
                  >
                    Open in UPI App (Paytm / PhonePe / GPay)
                  </a>
                </div>
              </div>

              <div className="detail-card">
                <h3 className="payment-section-title">Confirm Your Payment</h3>
                <p className="payment-help-text">
                  Scan the QR code with Paytm, PhonePe, Google Pay, or BHIM, pay{' '}
                  <strong>{selectedNumber.priceDisplay}</strong>, then enter
                  your <strong>UTR / Transaction Reference ID</strong> below to
                  activate your number.
                </p>

                <div className="method-list">
                  {[
                    'UPI QR (Paytm / GPay / PhonePe)',
                    'BHIM UPI',
                    'Paytm Wallet',
                  ].map((method) => (
                    <label
                      key={method}
                      className={`method-option ${paymentMethod === method ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="payment-method"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                      />
                      <span>{method}</span>
                    </label>
                  ))}
                </div>

                {paymentError && (
                  <div className="vn-alert vn-alert-error" role="alert">
                    <AlertCircle size={18} className="vn-alert-icon" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <form className="vn-form" onSubmit={handleSubmitPayment}>
                  <div className="vn-field">
                    <label htmlFor="utr-input">
                      UTR / UPI Transaction ID <span className="req-star">*</span>
                    </label>
                    <div className="vn-input-box">
                      <CreditCard size={17} className="vn-input-icon" />
                      <input
                        id="utr-input"
                        type="text"
                        placeholder="e.g. 412345678901"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        required
                        disabled={submittingOrder}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="vn-primary-btn full-width-btn"
                    disabled={submittingOrder}
                  >
                    {submittingOrder ? (
                      <>
                        <Loader2 size={18} className="spin" />
                        <span>Submitting Payment...</span>
                      </>
                    ) : (
                      <span>Submit &amp; Confirm Payment</span>
                    )}
                  </button>
                </form>

                <p className="secure-footnote">
                  <Lock size={14} /> Your payment is verified securely via Admin
                  Panel.
                </p>
              </div>
            </div>
          )}

          {/* PAYMENT SUBMITTED / SUCCESS VIEW */}
          {activeTab === 'payment-success' && lastSubmittedOrder && (
            <div className="narrow-panel">
              <div className="detail-card success-card">
                <div className="success-circle">
                  <Check size={38} />
                </div>
                <h2>Payment Submitted!</h2>
                <p className="success-subtitle">
                  Your payment request (UTR:{' '}
                  <strong>{lastSubmittedOrder.utr_number}</strong>) has been
                  received. Admin will verify and activate your virtual number
                  shortly.
                </p>

                <div className="success-number-box">
                  <span className="number-flag">
                    {lastSubmittedOrder.country === 'IN' ? '🇮🇳' : '🇺🇸'}
                  </span>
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
                    Back to Home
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
                    Select an Indian or US virtual number to get started right
                    away.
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
                        <span className="number-flag">
                          {ord.country === 'IN' ? '🇮🇳' : '🇺🇸'}
                        </span>
                        <div>
                          <div className="number-text">
                            {ord.virtual_number}
                          </div>
                          <div className="number-sub">
                            {ord.country === 'IN'
                              ? 'Indian Number'
                              : 'US Number'}{' '}
                            • UTR: {ord.utr_number}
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
                            : formatDate(ord.created_at)}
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
                    Your UPI QR payment receipts and verification statuses will
                    appear here.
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
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((ord) => (
                          <tr key={ord.id}>
                            <td>
                              <strong>{ord.virtual_number}</strong>
                            </td>
                            <td>{ord.price_display}</td>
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
                            <td>{formatDate(ord.created_at)}</td>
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
                      <Phone size={13} /> {phone || 'Phone required'}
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
                      Phone Number <span className="req-star">*</span>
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
                  <button
                    type="button"
                    className="profile-menu-item"
                    onClick={() => setActiveTab('help')}
                  >
                    <span>
                      <HelpCircle size={17} /> Help &amp; Support
                    </span>
                    <ChevronRight size={17} />
                  </button>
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
                <h2 className="section-label">Help &amp; Support (24/7)</h2>
                <div className="faq-list">
                  <div className="faq-item">
                    <h4>
                      <Clock size={16} /> How long does activation take?
                    </h4>
                    <p>
                      After scanning the Paytm UPI QR code and submitting your
                      UTR ID, your virtual number is verified and activated
                      quickly from our Admin dashboard.
                    </p>
                  </div>
                  <div className="faq-item">
                    <h4>
                      <QrCode size={16} /> Official Payment UPI ID
                    </h4>
                    <p>
                      Pay only to <strong>{UPI_MERCHANT_NAME}</strong> at UPI ID{' '}
                      <code>{UPI_ID}</code>.
                    </p>
                  </div>
                  <div className="faq-item">
                    <h4>
                      <ShieldCheck size={16} /> Privacy &amp; Security
                    </h4>
                    <p>
                      Your account and payment records are protected with
                      Supabase Row-Level Security.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Mobile Sticky Bottom Navigation (matches mobile mockup) */}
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
