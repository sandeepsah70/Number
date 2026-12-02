import {
  CheckCircle2,
  Globe,
  Headphones,
  Lock,
  Phone,
  ShieldCheck,
  Zap,
} from 'lucide-react'

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'signup') => void
}

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  return (
    <div className="landing-wrapper">
      {/* Desktop Navbar */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="vn-brand">
            <span className="vn-brand-icon">
              <Phone size={18} />
            </span>
            <span className="vn-brand-text">Virtual Number</span>
          </div>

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
              Sign Up
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Splash Hero (matches mobile mockup) */}
      <section className="mobile-splash">
        <div className="mobile-splash-content">
          <div className="splash-logo-circle">
            <Phone size={36} />
          </div>
          <h1 className="splash-title">Virtual Number</h1>
          <p className="splash-subtitle">
            Get a virtual number for calls, SMS and OTP. Keep your real number
            private and secure.
          </p>

          <div className="splash-pillars">
            <div className="splash-pillar">
              <ShieldCheck size={20} />
              <span>Privacy First</span>
            </div>
            <div className="splash-pillar">
              <Globe size={20} />
              <span>Global Coverage</span>
            </div>
            <div className="splash-pillar">
              <Zap size={20} />
              <span>Instant Activation</span>
            </div>
          </div>
        </div>

        <div className="mobile-splash-actions">
          <button
            type="button"
            className="btn-white-full"
            onClick={() => onOpenAuth('signup')}
          >
            Get Started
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

      {/* Desktop Hero (matches PC mockup) */}
      <section className="desktop-hero">
        <div className="desktop-hero-grid">
          <div className="hero-left">
            <span className="hero-pill">
              <ShieldCheck size={15} /> Indian &amp; US Virtual Numbers
            </span>
            <h1 className="hero-heading">
              Get a Virtual Number
              <br />
              for a Safer You
            </h1>
            <p className="hero-description">
              Call, text and receive OTPs with a virtual number. Keep your real
              number private and secure with instant activation.
            </p>

            <ul className="hero-checklist">
              <li>
                <CheckCircle2 size={19} /> Indian &amp; US Numbers
              </li>
              <li>
                <CheckCircle2 size={19} /> Instant Activation
              </li>
              <li>
                <CheckCircle2 size={19} /> 100% Secure
              </li>
              <li>
                <CheckCircle2 size={19} /> 24/7 Support
              </li>
            </ul>

            <div className="hero-cta-row">
              <button
                type="button"
                className="btn-primary-lg"
                onClick={() => onOpenAuth('login')}
              >
                Login
              </button>
              <button
                type="button"
                className="btn-outline-lg"
                onClick={() => onOpenAuth('signup')}
              >
                Sign Up
              </button>
            </div>
          </div>

          <div className="hero-right" aria-hidden="true">
            <div className="hero-phone-visual">
              <div className="hero-shield-badge">
                <Lock size={34} />
              </div>
              <div className="hero-float-card card-top">
                <span className="float-dot" />
                <span>+1 201 555 0123</span>
              </div>
              <div className="hero-float-card card-mid">
                <span className="otp-label">OTP</span>
                <strong>123456</strong>
              </div>
              <div className="hero-float-card card-bottom">
                <Headphones size={15} />
                <span>+91 98765 43210 • Active</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
