'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { requestOtp, verifyOtp } from './api'
import type { AuthUser } from './types'

const STORAGE_KEY = 'meetly.session'

type Stored = { token: string; expiresAt: number; user: AuthUser }

type AuthState = {
  status: 'loading' | 'signed-out' | 'signed-in'
  user: AuthUser | null
  token: string | null
  requestCode: (
    email: string,
    name?: string,
  ) => Promise<{ ok: boolean; email: string; expiresInSeconds: number; devCode?: string }>
  verifyCode: (email: string, code: string) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const [session, setSession] = useState<Stored | null>(null)
  const expiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clear = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore storage errors */
    }
    if (expiryTimer.current) clearTimeout(expiryTimer.current)
    setSession(null)
    setStatus('signed-out')
  }, [])

  const adopt = useCallback(
    (stored: Stored) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
      } catch {
        /* ignore quota errors */
      }
      setSession(stored)
      setStatus('signed-in')
      if (expiryTimer.current) clearTimeout(expiryTimer.current)
      expiryTimer.current = setTimeout(
        () => clear(),
        Math.max(0, stored.expiresAt - Date.now()),
      )
    },
    [clear],
  )

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY)
      const stored = raw ? (JSON.parse(raw) as Stored) : null
      if (stored && stored.token && stored.expiresAt > Date.now() + 5_000) {
        adopt(stored)
        return
      }
    } catch {
      /* ignore corrupt storage */
    }
    clear()
    return () => {
      if (expiryTimer.current) clearTimeout(expiryTimer.current)
    }
  }, [adopt, clear])

  const requestCode = useCallback(async (email: string, name?: string) => {
    return requestOtp(email, name)
  }, [])

  const verifyCode = useCallback(
    async (email: string, code: string) => {
      const res = await verifyOtp(email, code)
      adopt({
        token: res.token,
        expiresAt: res.expiresAt,
        user: res.user,
      })
    },
    [adopt],
  )

  const signOut = useCallback(() => {
    clear()
  }, [clear])

  const value = useMemo<AuthState>(
    () => ({
      status,
      user: session?.user ?? null,
      token: session?.token ?? null,
      requestCode,
      verifyCode,
      signOut,
    }),
    [status, session, requestCode, verifyCode, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
