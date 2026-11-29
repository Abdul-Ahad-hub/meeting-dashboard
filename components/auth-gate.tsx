'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { LogoBadge, Shell } from './shell'
import { ThemeToggle } from './theme-toggle'
import { Skeleton, buttonClass } from './ui'

function SignIn() {
  const { requestCode, verifyCode } = useAuth()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [devCode, setDevCode] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRequest(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setError(null)
    setBusy(true)
    try {
      const res = await requestCode(email.trim(), name.trim() || undefined)
      setEmail(res.email)
      setDevCode(res.devCode ?? null)
      setStep('code')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault()
    if (code.trim().length !== 6) {
      setError('Enter the 6-digit code sent to your email.')
      return
    }
    setError(null)
    setBusy(true)
    try {
      await verifyCode(email, code.trim())
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-8">
      <div className="card relative w-full max-w-[440px] p-8 text-center shadow-[var(--shadow)] sm:p-10">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <LogoBadge />
        <h1 className="mt-4 text-[22px] font-medium tracking-[-0.1px] text-ink">Meet Engagement</h1>
        <p className="mx-auto mt-2 max-w-[320px] text-[13.5px] leading-relaxed text-ink-2">
          {step === 'email'
            ? 'Verify your host email with a 6-digit code to view meeting attendance and engagement reports.'
            : `Enter the 6-digit verification code sent to ${email}.`}
        </p>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-bad-border bg-bad-tonal px-3.5 py-2.5 text-left text-xs leading-relaxed text-bad"
          >
            {error}
          </p>
        )}

        {step === 'email' ? (
          <form onSubmit={handleRequest} className="mt-6 space-y-3 text-left">
            <div>
              <label htmlFor="otp-email" className="mb-1 block text-xs font-medium text-ink-2">
                Host email
              </label>
              <input
                id="otp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="focus-ring h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-3"
              />
            </div>
            <div>
              <label htmlFor="otp-name" className="mb-1 block text-xs font-medium text-ink-2">
                Your name <span className="font-normal text-ink-3">(optional)</span>
              </label>
              <input
                id="otp-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="focus-ring h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-3"
              />
            </div>
            <button type="submit" disabled={busy} className={`${buttonClass('filled')} mt-2 w-full`}>
              <Mail className="size-4" />
              <span>{busy ? 'Sending code…' : 'Send verification code'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="mt-6 space-y-3 text-left">
            {devCode && (
              <div className="rounded-xl bg-warn-tonal px-3.5 py-2 text-xs text-warn">
                Local dev mode — verification code: <strong className="font-mono">{devCode}</strong>
              </div>
            )}
            <div>
              <label htmlFor="otp-code" className="mb-1 block text-xs font-medium text-ink-2">
                6-digit code
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="focus-ring h-12 w-full rounded-xl border border-line bg-surface px-3.5 text-center font-mono text-xl tracking-[0.4em] text-ink placeholder:tracking-normal placeholder:text-ink-3"
              />
            </div>
            <button type="submit" disabled={busy} className={`${buttonClass('filled')} w-full`}>
              {busy ? 'Verifying…' : 'Verify & sign in'}
            </button>
            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('email')
                  setCode('')
                  setError(null)
                }}
                className="inline-flex items-center gap-1 text-ink-2 hover:text-ink"
              >
                <ArrowLeft className="size-3.5" /> Change email
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  requestCode(email, name.trim() || undefined)
                    .then((res) => setDevCode(res.devCode ?? null))
                    .catch((err) => setError((err as Error).message))
                }
                className="font-medium text-blue hover:underline"
              >
                Resend code
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-line-subtle bg-surface-2 px-3.5 py-2.5 text-left text-xs leading-relaxed text-ink-2">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ink-2" />
          <span>Sign in with the email address you use to host Google Meet calls.</span>
        </div>
      </div>
    </div>
  )
}

/** Renders the app shell for signed-in users and the email OTP verification card otherwise. */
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
