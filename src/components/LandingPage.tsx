import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Headphones,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { getWhatsAppSupportUrl } from '../data/numbers'
import { IndiaFlag, UsaFlag, WhatsAppIcon } from './BrandIcons'

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'signup') => void
}

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  return (
    <div className="landing-wrapper">
      {/* Top Navbar (Desktop & Tablet) */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="vn-brand">
            <span className="vn-brand-icon">
              <Phone size={18} />
            </span>
            <div>
              <span className="vn-brand-text">Virtual Number</span>
              <span className="vn-brand-tag">PRO TELECOM</span>
            </div>
          </div>

          <div className="landing-nav-actions">
            <a
              href={getWhatsAppSupportUrl()}
              target="_blank"
              rel="noreferrer"
              className="btn-wa-outline"
            >
              <WhatsAppIcon size={17} />
              <span>WhatsApp Support</span>
            </a>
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
      </header>

      {/* Mobile Executive Splash */}
      <section className="mobile-splash">
        <div className="mobile-splash-top">
          <span className="live-status-pill">
            <span className="live-pulse" /> Instant Activation • 24/7 Live
          </span>
        </div>

        <div className="mobile-splash-content">
          <div className="splash-logo-circle">
            <Phone size={34} />
          </div>
          <h1 className="splash-title">Virtual Number</h1>
          <p className="splash-subtitle">
            Private Indian &amp; US virtual numbers for WhatsApp, Calls, SMS
            &amp; OTP verification.
          </p>

          <div className="splash-price-strip">
            <div className="splash-price-chip">
              <IndiaFlag size={24} />
              <div>
                <span>India</span>
                <strong>₹150</strong>
              </div>
            </div>
            <div className="splash-price-chip">
              <UsaFlag size={24} />
              <div>
                <span>USA</span>
                <strong>₹250</strong>
              </div>
            </div>
          </div>

          <div className="splash-pillars">
            <div className="splash-pillar">
              <WhatsAppIcon size={20} />
              <span>WhatsApp Ready</span>
            </div>
            <div className="splash-pillar">
              <ShieldCheck size={20} />
              <span>100% Private</span>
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

      {/* Desktop Executive Hero */}
      <section className="desktop-hero">
        <div className="desktop-hero-grid">
          <div className="hero-left">
            <span className="hero-pill">
              <Sparkles size={14} /> WhatsApp, Calls &amp; OTP Ready Numbers
            </span>
            <h1 className="hero-heading">
              Private Virtual Numbers
              <br />
              Built for <span className="hero-accent">Modern Privacy</span>
            </h1>
            <p className="hero-description">
              Get dedicated Indian (₹150) and US (₹250) virtual numbers for
              WhatsApp, business communication, and instant OTP verification —
              without exposing your personal SIM.
            </p>

            <div className="hero-pricing-row">
              <div className="hero-mini-price">
                <IndiaFlag size={26} />
                <div>
                  <span className="mini-country">Indian Number</span>
                  <strong>₹150 / 30 Days</strong>
                </div>
              </div>
              <div className="hero-mini-price">
                <UsaFlag size={26} />
                <div>
                  <span className="mini-country">US Number</span>
                  <strong>₹250 / 30 Days</strong>
                </div>
              </div>
            </div>

            <ul className="hero-checklist">
              <li>
                <WhatsAppIcon size={18} /> WhatsApp &amp; Business Ready
              </li>
              <li>
                <CheckCircle2 size={18} /> Instant UPI QR Activation
              </li>
              <li>
                <CheckCircle2 size={18} /> 100% Encrypted &amp; Private
              </li>
              <li>
                <CheckCircle2 size={18} /> 24/7 Priority Support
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
                onClick={() => onOpenAuth('login')}
              >
                Login to Dashboard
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
                <p>Calls • SMS • WhatsApp • OTP</p>
              </div>

              <div className="showcase-numbers-preview">
                <div className="preview-line">
                  <div className="preview-left">
                    <IndiaFlag size={24} />
                    <div>
                      <strong>+91 98765 43210</strong>
                      <span>India • ₹150</span>
                    </div>
                  </div>
                  <span className="wa-chip">
                    <WhatsAppIcon size={14} /> Ready
                  </span>
                </div>

                <div className="preview-line">
                  <div className="preview-left">
                    <UsaFlag size={24} />
                    <div>
                      <strong>+1 201 555 0123</strong>
                      <span>USA • ₹250</span>
                    </div>
                  </div>
                  <span className="wa-chip">
                    <WhatsAppIcon size={14} /> Ready
                  </span>
                </div>
              </div>

              <div className="showcase-otp-toast">
                <WhatsAppIcon size={18} />
                <div>
                  <span>WhatsApp Verification Code</span>
                  <strong>OTP: 482-910 • Delivered Instantly</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Strip */}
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
            <WhatsAppIcon size={20} />
            <span>WhatsApp Compatible</span>
          </div>
          <div className="trust-item">
            <Headphones size={20} />
            <span>Direct WhatsApp Help</span>
          </div>
        </div>
      </section>
    </div>
  )
}
