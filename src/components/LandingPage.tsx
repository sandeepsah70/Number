import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Headphones,
  HelpCircle,
  Home,
  Layers,
  Lock,
  Phone,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import {
  getWhatsAppSupportUrl,
  INDIAN_NUMBERS,
  SUPPORT_WHATSAPP_DISPLAY,
  UPI_ID,
  UPI_MERCHANT_NAME,
  US_NUMBERS,
} from '../data/numbers'
import { CountryFlagIcon, IndiaFlag, UsaFlag, WhatsAppIcon } from './BrandIcons'

export type PublicPage = 'home' | 'plans' | 'how-it-works' | 'support'

interface LandingPageProps {
  activePage: PublicPage
  onChangePage: (page: PublicPage) => void
  onOpenAuth: (mode: 'login' | 'signup') => void
}

export function LandingPage({
  activePage,
  onChangePage,
  onOpenAuth,
}: LandingPageProps) {
  const [previewCountry, setPreviewCountry] = useState<'IN' | 'US'>('IN')
  const previewNumbers =
    previewCountry === 'IN' ? INDIAN_NUMBERS : US_NUMBERS

  const navItems: { id: PublicPage; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'plans', label: 'Plans & Numbers', icon: Layers },
    { id: 'how-it-works', label: 'How It Works', icon: Zap },
    { id: 'support', label: 'Support', icon: HelpCircle },
  ]

  return (
    <div className="landing-wrapper">
      {/* Unified Responsive Top Navbar */}
      <header className="landing-nav always-visible">
        <div className="landing-nav-inner">
          <button
            type="button"
            className="vn-brand vn-brand-btn"
            onClick={() => onChangePage('home')}
          >
            <span className="vn-brand-icon">
              <Phone size={18} />
            </span>
            <div>
              <span className="vn-brand-text">Virtual Number</span>
              <span className="vn-brand-tag">PRO TELECOM</span>
            </div>
          </button>

          <nav className="landing-page-links" aria-label="Website pages">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`landing-page-link ${activePage === item.id ? 'active' : ''}`}
                onClick={() => onChangePage(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="landing-nav-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onOpenAuth('login')}
            >
              Login
            </button>
            <button
              type="button"
              className="btn-primary-sm"
              onClick={() => onOpenAuth('signup')}
            >
              Get Started
            </button>
          </div>
        </div>

        {/* Mobile Page Tabs Strip */}
        <nav className="mobile-public-tabs" aria-label="Mobile website pages">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-public-tab ${activePage === item.id ? 'active' : ''}`}
                onClick={() => onChangePage(item.id)}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </header>

      {/* ==================== PAGE 1: HOME ==================== */}
      {activePage === 'home' && (
        <>
          <section className="mobile-splash with-navbar">
            <div className="mobile-splash-top">
              <span className="live-status-pill">
                <span className="live-pulse" /> Instant Activation • 24/7 Live
              </span>
            </div>

            <div className="mobile-splash-content">
              <div className="splash-logo-circle">
                <Phone size={32} />
              </div>
              <h1 className="splash-title">Virtual Number</h1>
              <p className="splash-subtitle">
                Private Indian &amp; US virtual numbers for Calls, SMS &amp; OTP
                verification. Keep your personal number private.
              </p>

              <div className="splash-price-strip">
                <button
                  type="button"
                  className="splash-price-chip clickable-chip"
                  onClick={() => onChangePage('plans')}
                >
                  <IndiaFlag size={24} />
                  <div>
                    <span>India</span>
                    <strong>₹250</strong>
                  </div>
                </button>
                <button
                  type="button"
                  className="splash-price-chip clickable-chip"
                  onClick={() => onChangePage('plans')}
                >
                  <UsaFlag size={24} />
                  <div>
                    <span>USA</span>
                    <strong>₹450</strong>
                  </div>
                </button>
              </div>

              <div className="splash-pillars">
                <div className="splash-pillar">
                  <ShieldCheck size={20} />
                  <span>100% Private</span>
                </div>
                <div className="splash-pillar">
                  <Globe size={20} />
                  <span>IN &amp; US</span>
                </div>
                <div className="splash-pillar">
                  <Zap size={20} />
                  <span>Fast OTP</span>
                </div>
              </div>
            </div>

            <div className="mobile-splash-actions">
              <button
                type="button"
                className="btn-white-full"
                onClick={() => onOpenAuth('signup')}
              >
                <span>Get Started</span>
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                className="btn-splash-link"
                onClick={() => onOpenAuth('login')}
              >
                Already have an account? <strong>Login</strong>
              </button>
            </div>
          </section>

          <section className="desktop-hero">
            <div className="desktop-hero-grid">
              <div className="hero-left">
                <span className="hero-pill">
                  <Sparkles size={14} /> Calls, SMS &amp; OTP Ready Virtual Numbers
                </span>
                <h1 className="hero-heading">
                  Private Virtual Numbers
                  <br />
                  Built for <span className="hero-accent">Modern Privacy</span>
                </h1>
                <p className="hero-description">
                  Get dedicated Indian (₹250) and US (₹450) virtual numbers for
                  calls, business communication, and instant OTP verification —
                  without exposing your personal SIM.
                </p>

                <div className="hero-pricing-row">
                  <div className="hero-mini-price">
                    <IndiaFlag size={26} />
                    <div>
                      <span className="mini-country">Indian Number</span>
                      <strong>₹250 / 30 Days</strong>
                    </div>
                  </div>
                  <div className="hero-mini-price">
                    <UsaFlag size={26} />
                    <div>
                      <span className="mini-country">US Number</span>
                      <strong>₹450 / 30 Days</strong>
                    </div>
                  </div>
                </div>

                <ul className="hero-checklist">
                  <li>
                    <CheckCircle2 size={18} /> Indian &amp; US Numbers
                  </li>
                  <li>
                    <CheckCircle2 size={18} /> Easy QR Code Payment
                  </li>
                  <li>
                    <CheckCircle2 size={18} /> 100% Encrypted &amp; Private
                  </li>
                  <li>
                    <CheckCircle2 size={18} /> 24/7 Customer Support
                  </li>
                </ul>

                <div className="hero-cta-row">
                  <button
                    type="button"
                    className="btn-primary-lg"
                    onClick={() => onOpenAuth('signup')}
                  >
                    <span>Create Account</span>
                    <ArrowRight size={18} />
                  </button>
                  <button
                    type="button"
                    className="btn-outline-lg"
                    onClick={() => onChangePage('plans')}
                  >
                    View Plans &amp; Numbers
                  </button>
                </div>
              </div>

              <div className="hero-right" aria-hidden="true">
                <div className="hero-showcase-card">
                  <div className="showcase-top-bar">
                    <span className="showcase-status">
                      <span className="live-pulse" /> Active Line
                    </span>
                    <span className="showcase-time">
                      <Clock size={13} /> 30-Day Validity
                    </span>
                  </div>

                  <div className="showcase-shield-wrap">
                    <div className="showcase-shield">
                      <Lock size={30} />
                    </div>
                    <h3>Protected Identity</h3>
                    <p>Calls • SMS • Instant OTP</p>
                  </div>

                  <div className="showcase-numbers-preview">
                    <div className="preview-line">
                      <div className="preview-left">
                        <IndiaFlag size={24} />
                        <div>
                          <strong>+91 98765 43210</strong>
                          <span>India • ₹250 / 30 Days</span>
                        </div>
                      </div>
                      <span className="ready-chip">Available</span>
                    </div>

                    <div className="preview-line">
                      <div className="preview-left">
                        <UsaFlag size={24} />
                        <div>
                          <strong>+1 201 555 0123</strong>
                          <span>USA • ₹450 / 30 Days</span>
                        </div>
                      </div>
                      <span className="ready-chip">Available</span>
                    </div>
                  </div>

                  <div className="showcase-otp-toast">
                    <ShieldCheck size={20} color="#2563eb" />
                    <div>
                      <span>Instant Verification Code</span>
                      <strong>OTP: 482-910 • Delivered Securely</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="desktop-trust-strip">
              <div className="trust-item">
                <ShieldCheck size={20} />
                <span>Zero SIM Exposure</span>
              </div>
              <div className="trust-item">
                <Globe size={20} />
                <span>India &amp; USA Coverage</span>
              </div>
              <div className="trust-item">
                <Zap size={20} />
                <span>Fast Verification</span>
              </div>
              <div className="trust-item">
                <Headphones size={20} />
                <span>24/7 Customer Support</span>
              </div>
            </div>
          </section>
        </>
      )}

      {/* ==================== PAGE 2: PLANS & NUMBERS ==================== */}
      {activePage === 'plans' && (
        <section className="public-page-section">
          <div className="public-page-container">
            <div className="public-page-header">
              <span className="hero-pill">
                <Layers size={14} /> Transparent Pricing in INR
              </span>
              <h1>Plans &amp; Virtual Numbers</h1>
              <p>
                Simple 30-day plans with zero hidden fees. Pay via UPI QR code
                after creating your account.
              </p>
            </div>

            <div className="country-cards-grid" style={{ marginBottom: 32 }}>
              <div className="country-card">
                <div className="country-card-header">
                  <div className="country-card-top">
                    <span className="flag-box">
                      <IndiaFlag size={34} />
                    </span>
                    <div>
                      <h3>Indian Virtual Number</h3>
                      <p className="country-price">
                        <strong>₹250</strong> <span>/ 30 Days</span>
                      </p>
                    </div>
                  </div>
                  <span className="plan-badge">Most Popular</span>
                </div>
                <ul className="plan-bullet-list">
                  <li>
                    <CheckCircle2 size={16} /> +91 Dedicated Indian Number
                  </li>
                  <li>
                    <CheckCircle2 size={16} /> Receive Calls, SMS &amp; OTPs
                  </li>
                  <li>
                    <CheckCircle2 size={16} /> Live Dashboard Message Inbox
                  </li>
                  <li>
                    <CheckCircle2 size={16} /> Full 30 Days Validity
                  </li>
                </ul>
                <button
                  type="button"
                  className="vn-primary-btn"
                  onClick={() => onOpenAuth('signup')}
                >
                  Buy Indian Number (₹250)
                </button>
              </div>

              <div className="country-card featured-country">
                <div className="country-card-header">
                  <div className="country-card-top">
                    <span className="flag-box">
                      <UsaFlag size={34} />
                    </span>
                    <div>
                      <h3>US Virtual Number</h3>
                      <p className="country-price">
                        <strong>₹450</strong> <span>/ 30 Days</span>
                      </p>
                    </div>
                  </div>
                  <span className="plan-badge">International</span>
                </div>
                <ul className="plan-bullet-list">
                  <li>
                    <CheckCircle2 size={16} /> +1 Dedicated USA Number
                  </li>
                  <li>
                    <CheckCircle2 size={16} /> International OTP &amp; Calls
                  </li>
                  <li>
                    <CheckCircle2 size={16} /> Instant UPI QR Payment (INR)
                  </li>
                  <li>
                    <CheckCircle2 size={16} /> Full 30 Days Validity
                  </li>
                </ul>
                <button
                  type="button"
                  className="vn-primary-btn"
                  onClick={() => onOpenAuth('signup')}
                >
                  Buy US Number (₹450)
                </button>
              </div>
            </div>

            <div className="available-header">
              <div>
                <h2 className="section-label">Preview Available Numbers</h2>
                <p className="section-sub">
                  Sign up or login to select and activate any number below.
                </p>
              </div>
              <div className="country-switch">
                <button
                  type="button"
                  className={`country-tab-btn ${previewCountry === 'IN' ? 'active' : ''}`}
                  onClick={() => setPreviewCountry('IN')}
                >
                  <IndiaFlag size={18} /> Indian (₹250)
                </button>
                <button
                  type="button"
                  className={`country-tab-btn ${previewCountry === 'US' ? 'active' : ''}`}
                  onClick={() => setPreviewCountry('US')}
                >
                  <UsaFlag size={18} /> US (₹450)
                </button>
              </div>
            </div>

            <div className="numbers-grid">
              {previewNumbers.map((item) => (
                <div key={item.id} className="number-card">
                  <div className="number-card-info">
                    <CountryFlagIcon country={item.country} size={30} />
                    <div>
                      <div className="number-text">{item.number}</div>
                      <div className="number-meta-row">
                        <span className="number-price-tag">
                          {item.priceDisplay}
                        </span>
                        <span className="validity-tag">30 Days</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="select-btn"
                    onClick={() => onOpenAuth('signup')}
                  >
                    Get Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== PAGE 3: HOW IT WORKS ==================== */}
      {activePage === 'how-it-works' && (
        <section className="public-page-section">
          <div className="public-page-container">
            <div className="public-page-header">
              <span className="hero-pill">
                <Zap size={14} /> 3 Easy Steps
              </span>
              <h1>How Virtual Number Works</h1>
              <p>
                Activate your Indian (₹250) or US (₹450) virtual number in under
                2 minutes and receive messages right on your dashboard.
              </p>
            </div>

            <div className="steps-grid">
              <div className="step-card">
                <div className="step-num">01</div>
                <h3>Create Your Account</h3>
                <p>
                  Sign up with your Full Name, Email, and Phone Number. Your
                  dashboard is protected with encrypted Supabase authentication.
                </p>
              </div>

              <div className="step-card">
                <div className="step-num">02</div>
                <h3>Select Number &amp; Pay via QR</h3>
                <p>
                  Pick an Indian (₹250) or US (₹450) number, scan our verified
                  UPI QR code, and submit your 12-digit UTR number.
                </p>
              </div>

              <div className="step-card">
                <div className="step-num">03</div>
                <h3>Receive OTP &amp; Messages</h3>
                <p>
                  Once verified, your Active Number and all incoming messages /
                  OTPs show directly inside your dashboard.
                </p>
              </div>
            </div>

            <div className="why-grid" style={{ marginTop: 28 }}>
              <div className="why-card">
                <ShieldCheck size={22} className="why-icon" />
                <div>
                  <strong>Privacy First</strong>
                  <span>Keep your personal SIM hidden</span>
                </div>
              </div>
              <div className="why-card">
                <QrCode size={22} className="why-icon" />
                <div>
                  <strong>QR Code UPI</strong>
                  <span>Fast &amp; verified payment</span>
                </div>
              </div>
              <div className="why-card">
                <Clock size={22} className="why-icon" />
                <div>
                  <strong>30-Day Validity</strong>
                  <span>Full month coverage</span>
                </div>
              </div>
              <div className="why-card">
                <Headphones size={22} className="why-icon" />
                <div>
                  <strong>24/7 Support</strong>
                  <span>Always ready to help</span>
                </div>
              </div>
            </div>

            <div className="public-cta-banner">
              <div>
                <h3>Ready to protect your privacy?</h3>
                <p>Create your account and get your virtual number today.</p>
              </div>
              <div className="hero-cta-row">
                <button
                  type="button"
                  className="btn-primary-lg"
                  onClick={() => onOpenAuth('signup')}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  className="btn-outline-lg"
                  onClick={() => onOpenAuth('login')}
                >
                  Login
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== PAGE 4: SUPPORT & FAQ ==================== */}
      {activePage === 'support' && (
        <section className="public-page-section">
          <div className="public-page-container narrow-public">
            <div className="public-page-header">
              <span className="hero-pill">
                <Headphones size={14} /> Customer Support
              </span>
              <h1>Help &amp; Customer Support</h1>
              <p>
                Have questions about activation, QR payment, or your active
                number? Reach our support team anytime.
              </p>
            </div>

            <div className="detail-card" style={{ marginBottom: 20 }}>
              <div className="support-hero-row">
                <div>
                  <h2 style={{ margin: '0 0 6px', fontSize: '1.2rem' }}>
                    WhatsApp Customer Support
                  </h2>
                  <p
                    style={{
                      margin: 0,
                      color: 'var(--text-muted)',
                      fontSize: '0.9rem',
                    }}
                  >
                    Direct helpdesk for order verification and activation:{' '}
                    <strong>{SUPPORT_WHATSAPP_DISPLAY}</strong>
                  </p>
                </div>
                <a
                  href={getWhatsAppSupportUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-wa-support"
                >
                  <WhatsAppIcon size={20} />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="detail-card">
              <h3 className="section-label">Frequently Asked Questions</h3>
              <div className="faq-list">
                <div className="faq-item">
                  <h4>What are the prices for Indian and US numbers?</h4>
                  <p>
                    Indian Virtual Numbers cost <strong>₹250</strong> for 30
                    days, and US Virtual Numbers cost <strong>₹450</strong> for
                    30 days.
                  </p>
                </div>
                <div className="faq-item">
                  <h4>How do I pay for a number?</h4>
                  <p>
                    Login to your dashboard, select a number, and scan the
                    official UPI QR code ({UPI_MERCHANT_NAME} —{' '}
                    <code>{UPI_ID}</code>). Enter your UTR number to submit.
                  </p>
                </div>
                <div className="faq-item">
                  <h4>Where do I see my active number and messages?</h4>
                  <p>
                    Once approved by Admin, your active number and all received
                    messages / OTPs appear directly inside your logged-in
                    dashboard.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="public-footer">
        <div className="public-footer-inner">
          <span>© 2026 Virtual Number. All rights reserved.</span>
          <div className="footer-links">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="footer-link-btn"
                onClick={() => onChangePage(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {/* Customer Support Floating WhatsApp Icon Only */}
      <a
        href={getWhatsAppSupportUrl()}
        target="_blank"
        rel="noreferrer"
        className="floating-wa-btn landing-wa-btn"
        aria-label="Customer Support on WhatsApp"
        title="Customer Support (WhatsApp)"
      >
        <WhatsAppIcon size={28} />
      </a>
    </div>
  )
}
