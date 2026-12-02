import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Loader2 } from 'lucide-react'
import { supabase } from './lib/supabase'
import { AuthForm } from './components/AuthForm'
import { Dashboard } from './components/Dashboard'
import './App.css'

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [initializing, setInitializing] = useState(true)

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

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (initializing) {
    return (
      <main className="page-container">
        <div className="loading-screen">
          <Loader2 size={28} className="spin" />
          <p>Connecting to Supabase...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="page-container">
      <div className="ambient-glow glow-one" aria-hidden="true" />
      <div className="ambient-glow glow-two" aria-hidden="true" />
      {session?.user ? <Dashboard user={session.user} /> : <AuthForm />}
    </main>
  )
}

export default App
