import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowRight,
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
import { supabase } from '../lib/supabase'

type AuthMode = 'login' | 'signup'

interface FeedbackState {
  type: 'error' | 'success'
  message: string
}

export function AuthForm() {
  const [mode, setMode] = useState<AuthMode>('login')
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

    if (!trimmedEmail) {
      setFeedback({ type: 'error', message: 'Please enter your email address.' })
      return
    }

    if (password.length < 6) {
      setFeedback({
        type: 'error',
        message: 'Password must be at least 6 characters long.',
      })
      return
    }

    if (mode === 'signup') {
      if (!trimmedName) {
        setFeedback({ type: 'error', message: 'Please enter your full name.' })
        return
      }
      if (password !== confirmPassword) {
        setFeedback({ type: 'error', message: 'Passwords do not match.' })
        return
      }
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
              phone: trimmedPhone || null,
            },
          },
        })

        if (error) {
          setFeedback({ type: 'error', message: error.message })
          return
        }

        if (data.session && data.user) {
          // Ensure profile fields are synced right away
          await supabase.from('profiles').upsert(
            {
              id: data.user.id,
              full_name: trimmedName,
              email: trimmedEmail,
              phone: trimmedPhone || null,
            },
            { onConflict: 'id' }
          )

          setFeedback({
            type: 'success',
            message: 'Account created and saved to Supabase! Signing you in...',
          })
        } else {
          setFeedback({
            type: 'success',
            message:
              'Account created! Please check your email inbox to confirm your address before logging in.',
          })
          setMode('login')
          setPassword('')
          setConfirmPassword('')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        })

        if (error) {
          setFeedback({ type: 'error', message: error.message })
          return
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
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand-header">
          <div className="brand-badge">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 className="brand-title">Number</h1>
            <p className="brand-subtitle">
              {mode === 'login'
                ? 'Welcome back. Sign in to your account.'
                : 'Create your account — synced directly with Supabase.'}
            </p>
          </div>
        </div>

        <div className="mode-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`mode-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
            disabled={loading}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`mode-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
            disabled={loading}
          >
            Sign Up
          </button>
        </div>

        {feedback && (
          <div
            className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}
            role="alert"
          >
            {feedback.type === 'error' ? (
              <AlertCircle size={18} className="alert-icon" />
            ) : (
              <CheckCircle2 size={18} className="alert-icon" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {mode === 'signup' && (
            <div className="field-group">
              <label htmlFor="full-name" className="field-label">
                Full Name
              </label>
              <div className="input-wrap">
                <User size={17} className="input-icon" />
                <input
                  id="full-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Sandeep Sah"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>
          )}

          <div className="field-group">
            <label htmlFor="email" className="field-label">
              Email Address
            </label>
            <div className="input-wrap">
              <Mail size={17} className="input-icon" />
              <input
                id="email"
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
            <div className="field-group">
              <label htmlFor="phone" className="field-label">
                Phone Number <span className="optional-tag">(Optional)</span>
              </label>
              <div className="input-wrap">
                <Phone size={17} className="input-icon" />
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
          )}

          <div className="field-group">
            <label htmlFor="password" className="field-label">
              Password
            </label>
            <div className="input-wrap">
              <Lock size={17} className="input-icon" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                disabled={loading}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div className="field-group">
              <label htmlFor="confirm-password" className="field-label">
                Confirm Password
              </label>
              <div className="input-wrap">
                <Lock size={17} className="input-icon" />
                <input
                  id="confirm-password"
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

          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="spin" />
                <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
              </>
            ) : (
              <>
                <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          {mode === 'login' ? (
            <p>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => switchMode('signup')}
              >
                Sign up
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                className="link-btn"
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
