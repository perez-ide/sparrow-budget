import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import { supabase } from '../services/supabase'

const AuthContext = createContext({ user: null, session: null, loading: true })

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    if (!supabase) {
      setLoading(false)
      return () => { mountedRef.current = false }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!mountedRef.current) return
      setSession(s)
      setUser(s?.user ?? null)
      if (s) setLoading(false)
    })

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!mountedRef.current) return
      setSession(s)
      setUser(s?.user ?? null)
      if (s) setLoading(false)
    }).catch(() => {
      if (mountedRef.current) setLoading(false)
    })

    const timeoutId = setTimeout(() => {
      if (mountedRef.current) setLoading(false)
    }, 10000)

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
      clearTimeout(timeoutId)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, session, loading }}>
      {children}
    </AuthContext.Provider>
  )
}
