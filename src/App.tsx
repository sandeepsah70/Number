import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Loader2 } from 'lucide-react'
import { supabase } from './lib/supabase'
import { LandingPage, type PublicPage } from './components/LandingPage'
import { AuthForm } from './components/AuthForm'
import { AppShell } from './components/AppShell'
import { AdminPanel } from './components/AdminPanel'
import './App.css'

function isAdminLocation(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase()
  const hash = window.location.hash.replace(/\/+$/, '').toLowerCase()
  return (
    path.endsWith('/admin') ||
    hash === '#/admin' ||
    hash === '#admin'
  )
}

function getInitialPublicPage(): PublicPage {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase()
  if (path.endsWith('/plans')) return 'plans'
  if (path.endsWith('/how-it-works')) return 'how-it-works'
  if (path.endsWith('/support')) return 'support'
  return 'home'
}

function getBasePath(): string {
  const base = import.meta.env.BASE_URL || '/'
  return base.endsWith('/') ? base : `${base}/`
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [initializing, setInitializing] = useState(true)
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    isAdminLocation()
  )
  const [publicPage, setPublicPage] = useState<PublicPage>(() =>
    getInitialPublicPage()
  )
  const [authView, setAuthView] = useState<'landing' | 'login' | 'signup'>(
    'landing'
  )

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setInitializing(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setInitializing(false)
    })

    const handlePopState = () => {
      setIsAdminRoute(isAdminLocation())
      setPublicPage(getInitialPublicPage())
    }
    window.addEventListener('popstate', handlePopState)
    window.addEventListener('hashchange', handlePopState)

    return () => {
      mounted = false
      subscription.unsubscribe()
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('hashchange', handlePopState)
    }
  }, [])

  const navigateToAdmin = () => {
    const target = `${getBasePath()}admin`
    window.history.pushState({}, '', target)
    setIsAdminRoute(true)
  }

  const navigateToHome = () => {
    const target = getBasePath()
    window.history.pushState({}, '', target)
    setIsAdminRoute(false)
    setPublicPage('home')
  }

  const navigatePublicPage = (page: PublicPage) => {
    const slug = page === 'home' ? '' : page
    const target = `${getBasePath()}${slug}`
    window.history.pushState({}, '', target)
    setPublicPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (initializing) {
    return (
      <div className="app-loading">
        <Loader2 size={28} className="spin" />
        <p>Loading Virtual Number...</p>
      </div>
    )
  }

  if (isAdminRoute) {
    return (
      <AdminPanel user={session?.user ?? null} onGoHome={navigateToHome} />
    )
  }

  if (session?.user) {
    return <AppShell user={session.user} onOpenAdmin={navigateToAdmin} />
  }

  if (authView === 'login' || authView === 'signup') {
    return (
      <AuthForm
        key={authView}
        initialMode={authView}
        onBack={() => setAuthView('landing')}
      />
    )
  }

  return (
    <LandingPage
      activePage={publicPage}
      onChangePage={navigatePublicPage}
      onOpenAuth={(mode) => setAuthView(mode)}
    />
  )
}

export default App
