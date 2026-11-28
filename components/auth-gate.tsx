'use client'

import type { ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { LogoBadge, Shell } from './shell'
import { ThemeToggle } from './theme-toggle'
import { Skeleton } from './ui'

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6l7.9-6.2z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  )
}

function SignIn() {
  const { signIn, status, error, configured } = useAuth()
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-8">
      <div className="card relative w-full max-w-[440px] p-8 text-center shadow-[var(--shadow)] sm:p-10">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <LogoBadge />
        <h1 className="mt-4 text-[22px] font-medium tracking-[-0.1px] text-ink">Meet Engagement</h1>
        <p className="mx-auto mt-2 max-w-[320px] text-[13.5px] leading-relaxed text-ink-2">
          Sign in with your Google Account to view engagement insights from your Google Meet sessions.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-bad-border bg-bad-tonal px-3.5 py-2.5 text-left text-xs leading-relaxed text-bad"
          >
            {error}
          </p>
        )}

        {configured ? (
          <button
            onClick={signIn}
            disabled={status === 'signing-in'}
            className="focus-ring mt-6 inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-full border border-line bg-surface px-4 text-[13.5px] font-medium text-ink shadow-xs transition-colors hover:bg-surface-2 disabled:opacity-60"
          >
            <GoogleG />
            <span>{status === 'signing-in' ? 'Waiting for Google…' : 'Continue with Google'}</span>
          </button>
        ) : (
          <div className="mt-6 rounded-2xl bg-warn-tonal px-4 py-3 text-left text-sm text-warn">
            Google sign-in isn&apos;t configured. Set{' '}
            <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> to a Web OAuth client
            ID (see README).
          </div>
        )}

        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-line-subtle bg-surface-2 px-3.5 py-2.5 text-left text-xs leading-relaxed text-ink-2">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ink-2" />
          <span>
            Scoped strictly to your Google account. You only ever see sessions recorded by your own
            extension.
          </span>
        </div>
      </div>
    </div>
  )
}

/** Renders the app shell for signed-in users and the sign-in card otherwise. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  if (status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Skeleton className="h-40 w-72" />
      </div>
    )
  }
  if (status !== 'signed-in') return <SignIn />
  return <Shell>{children}</Shell>
}
