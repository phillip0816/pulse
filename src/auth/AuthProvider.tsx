import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

type AuthState = {
  loading: boolean
  session: Session | null
  profile: Profile | null
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

// Last loaded profile, kept on the device. Only a convenience: the database
// stays the source of truth, and storage may be unavailable (private mode).
const CACHE_KEY = 'pulse.profile'
function readCachedProfile(userId: string): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Profile | null
    return p?.id === userId ? p : null
  } catch {
    return null
  }
}
function writeCachedProfile(p: Profile) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(p)) } catch { /* ignore */ }
}

// Keeps the signed-in session and that user's profile available everywhere.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [booting, setBooting] = useState(true)
  // Which user id the current `profile` was fetched for. While it differs from
  // the session's user, we are still loading (avoids flashing onboarding).
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null)
      setLoadedFor(null)
      return
    }
    // Show the last known profile at once (fast start, works offline),
    // then refresh it from the database in the background.
    const cached = readCachedProfile(userId)
    if (cached) {
      setProfile(cached)
      setLoadedFor(userId)
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, photo_url, city, activity, pace_sec_km')
      .eq('id', userId)
      .single()
    if (error && cached) return // offline or server hiccup: keep the cached profile
    setProfile(data)
    setLoadedFor(userId)
    if (data) writeCachedProfile(data)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setBooting(false)
      loadProfile(data.session?.user.id)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      // Don't await Supabase calls inside this callback (the docs warn it can deadlock).
      setTimeout(() => loadProfile(newSession?.user.id), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const value: AuthState = {
    loading: booting || (!!session && loadedFor !== session.user.id),
    session,
    profile,
    refreshProfile: () => loadProfile(session?.user.id),
    signOut: async () => {
      try { localStorage.removeItem(CACHE_KEY) } catch { /* ignore */ }
      await supabase.auth.signOut()
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Onboarding is done once the profile has a name and a city. */
export function isOnboarded(p: Profile | null) {
  return !!p && p.name.trim().length > 0 && !!p.city
}
