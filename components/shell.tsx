'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LayoutDashboard, ListVideo, LogOut, Users } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { ThemeToggle } from './theme-toggle'

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={cn('size-7', className)} aria-hidden>
      <path fill="#00832D" d="M27 24l10.5 12V12L27 24z" />
      <path fill="#0066DA" d="M6 31.5V36c0 2.2 1.8 4 4 4h17v-8.5H6z" />
      <path fill="#E94235" d="M27 12H10c-2.2 0-4 1.8-4 4v15.5l21-19.5z" />
      <path
        fill="#2684FC"
        d="M27 24v16h3.5c1.3 0 2.5-.6 3.3-1.7L41 28.5c1.3-1.8 1.3-4.2 0-6l-7.2-9.8C33 11.6 31.8 11 30.5 11H27v13z"
      />
      <path fill="#00AC47" d="M37.5 12L27 24V12h10.5z" />
      <path fill="#FFBA00" d="M6 16.5v15h21V12H10c-2.2 0-4 1.8-4 4.5z" />
    </svg>
  )
}

export function LogoBadge({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'mx-auto inline-flex size-14 items-center justify-center rounded-2xl border border-line-subtle bg-surface-2 shadow-xs',
        className,
      )}
      aria-hidden
    >
      <Logo className="size-7" />
    </div>
  )
}

const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/meetings', label: 'Meetings', icon: Users },
  { href: '/sessions', label: 'Sessions', icon: ListVideo },
]

const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname.startsWith(href)

function AccountMenu() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node))
        setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  if (!user) return null
  const initial = user.name.trim().charAt(0).toUpperCase()

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="focus-ring grid size-9 place-items-center overflow-hidden rounded-full bg-blue text-sm font-medium text-blue-on"
        aria-label="Account"
        aria-expanded={open}
      >
        {user.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.picture}
            alt=""
            referrerPolicy="no-referrer"
            className="size-full object-cover"
          />
        ) : (
          initial
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-72 rounded-[20px] border border-line-subtle bg-surface p-3 shadow-[var(--shadow)]">
          <div className="flex items-center gap-3 rounded-[16px] border border-line-subtle bg-surface-2 px-3.5 py-2.5">
            <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-blue text-sm font-medium text-blue-on">
              {user.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.picture}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-full object-cover"
                />
              ) : (
                initial
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium text-ink">{user.name}</div>
              <div className="truncate text-[11.5px] text-ink-2">{user.email}</div>
            </div>
          </div>
          <button
            onClick={signOut}
            className="focus-ring mt-2.5 flex h-9 w-full items-center justify-center gap-2 rounded-full border border-line text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line-subtle bg-surface/95 px-4 backdrop-blur sm:px-6">
        <Link href="/" className="focus-ring flex items-center gap-2.5 rounded-full pr-3">
          <Logo />
          <span className="text-[18px] leading-none font-medium tracking-[-0.1px] text-ink">
            <span className="hidden sm:inline">Meet </span>Engagement
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <AccountMenu />
        </div>
      </header>

      <div className="flex">
        <nav
          aria-label="Primary"
          className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-20 shrink-0 flex-col items-center gap-3 pt-4 md:flex"
        >
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href)
            return (
              <Link
                key={href}
                href={href}
                className="focus-ring group flex w-16 flex-col items-center gap-1 rounded-2xl py-1"
                aria-current={active ? 'page' : undefined}
              >
                <span
                  className={cn(
                    'grid h-8 w-14 place-items-center rounded-full transition-colors',
                    active
                      ? 'bg-blue-tonal text-blue-tonal-ink'
                      : 'text-ink-2 group-hover:bg-surface-3',
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span className={cn('text-xs', active ? 'font-medium text-ink' : 'text-ink-2')}>
                  {label}
                </span>
              </Link>
            )
          })}
        </nav>

        <main className="min-w-0 flex-1 px-4 pt-5 pb-28 sm:px-6 md:pb-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line-subtle bg-surface/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
      >
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              className="focus-ring flex flex-1 flex-col items-center gap-1 rounded-2xl py-1"
              aria-current={active ? 'page' : undefined}
            >
              <span
                className={cn(
                  'grid h-8 w-16 place-items-center rounded-full',
                  active ? 'bg-blue-tonal text-blue-tonal-ink' : 'text-ink-2',
                )}
              >
                <Icon className="size-5" />
              </span>
              <span className={cn('text-xs', active ? 'font-medium text-ink' : 'text-ink-2')}>
                {label}
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
