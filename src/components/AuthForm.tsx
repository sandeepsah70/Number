import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import { recordLoginActivity, supabase } from '../lib/supabase'
import { WhatsAppIcon } from './BrandIcons'

type AuthMode = 'login' | 'signup'

interface AuthFormProps {
  initialMode?: AuthMode
  onBack?: () => void
}

interface FeedbackState {
  type: 'error' | 'success'
  message: string
}

export function AuthForm({ initialMode = 'login', onBack }: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<FeedbackState | null>(null)

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setFeedback(null)
    setConfirmPassword('')
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFeedback(null)

    const trimmedEmail = email.trim().toLowerCase()
    const trimmedName = fullName.trim()
    const trimmedPhone = phone.trim()
    const phoneDigits = trimmedPhone.replace(/\D/g, '')

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFeedback({
        type: 'error',
        message: 'Please enter a valid email address.',
      })
      return
    }

    if (mode === 'signup') {
      if (!trimmedName) {
        setFeedback({ type: 'error', message: 'Please enter your full name.' })
        return
      }
      if (!trimmedPhone || phoneDigits.length < 10) {
        setFeedback({
          type: 'error',
          message: 'Please enter a valid 10-digit phone number (required).',
        })
        return
      }
    }

    if (password.length < 6) {
      setFeedback({
        type: 'error',
        message: 'Password must be at least 6 characters long.',
      })
      return
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setFeedback({ type: 'error', message: 'Passwords do not match.' })
      return
    }

    setLoading(true)

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: trimmedName,
              phone: trimmedPhone,
            },
          },
        })

        if (error) {
          setFeedback({ type: 'error', message: error.message })
          return
        }

        if (data.session && data.user) {
          await supabase.from('profiles').upsert(
            {
              id: data.user.id,
              full_name: trimmedName,
              email: trimmedEmail,
              phone: trimmedPhone,
              last_login_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          )

          setFeedback({
            type: 'success',
            message: 'Account created! Redirecting to dashboard...',
          })
        } else {
          setFeedback({
            type: 'success',
            message:
              'Account created! Please check your email inbox to confirm before logging in.',
          })
          setMode('login')
          setPassword('')
          setConfirmPassword('')
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        })

        if (error) {
          setFeedback({ type: 'error', message: error.message })
          return
        }

        if (data.user) {
          await recordLoginActivity(data.user)
        }
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Something went wrong. Please try again.',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-top-bar">
          {onBack ? (
            <button
              type="button"
              className="auth-back-btn"
              onClick={onBack}
              aria-label="Back to home"
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
          ) : (
            <span />
          )}
          <span className="auth-secure-tag">
            <ShieldCheck size={14} /> Encrypted
          </span>
        </div>

        <div className="auth-logo-block">
          <div className="vn-logo-square">
            <Phone size={25} />
          </div>
          <h1 className="auth-heading">Virtual Number</h1>
          <p className="auth-subheading">
            {mode === 'login'
              ? 'Sign in to access your virtual numbers'
              : 'Create your account in seconds'}
          </p>
        </div>

        <div className="segmented-tabs" role="tablist" aria-label="Auth mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`segmented-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
            disabled={loading}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`segmented-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
            disabled={loading}
          >
            Sign Up
          </button>
        </div>

        {feedback && (
          <div
            className={`vn-alert ${feedback.type === 'error' ? 'vn-alert-error' : 'vn-alert-success'}`}
            role="alert"
          >
            {feedback.type === 'error' ? (
              <AlertCircle size={18} className="vn-alert-icon" />
            ) : (
              <CheckCircle2 size={18} className="vn-alert-icon" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form className="vn-form" onSubmit={handleSubmit} noValidate>
          {mode === 'signup' && (
            <div className="vn-field">
              <label htmlFor="vn-fullname">
                Full Name <span className="req-star">*</span>
              </label>
              <div className="vn-input-box">
                <User size={17} className="vn-input-icon" />
                <input
                  id="vn-fullname"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>
          )}

          <div className="vn-field">
            <label htmlFor="vn-email">
              Email Address <span className="req-star">*</span>
            </label>
            <div className="vn-input-box">
              <Mail size={17} className="vn-input-icon" />
              <input
                id="vn-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div className="vn-field">
              <label htmlFor="vn-phone">
                Phone / WhatsApp Number <span className="req-star">*</span>
              </label>
              <div className="vn-input-box">
                <Phone size={17} className="vn-input-icon" />
                <input
                  id="vn-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>
          )}

          <div className="vn-field">
            <label htmlFor="vn-password">
              Password <span className="req-star">*</span>
            </label>
            <div className="vn-input-box">
              <Lock size={17} className="vn-input-icon" />
              <input
                id="vn-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                disabled={loading}
              />
              <button
                type="button"
                className="vn-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div className="vn-field">
              <label htmlFor="vn-confirm-password">
                Confirm Password <span className="req-star">*</span>
              </label>
              <div className="vn-input-box">
                <Lock size={17} className="vn-input-icon" />
                <input
                  id="vn-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  disabled={loading}
                />
              </div>
            </div>
          )}

          <button type="submit" className="vn-submit-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="spin" />
                <span>
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </span>
              </>
            ) : (
              <span>{mode === 'login' ? 'Login' : 'Create Account'}</span>
            )}
          </button>
        </form>

        <div className="auth-wa-note">
          <WhatsAppIcon size={16} />
          <span>India (₹150) &amp; US (₹250) WhatsApp-ready virtual numbers</span>
        </div>

        <div className="auth-switch-footer">
          {mode === 'login' ? (
            <p>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                className="vn-link-btn"
                onClick={() => switchMode('signup')}
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                className="vn-link-btn"
                onClick={() => switchMode('login')}
              >
                Login
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
