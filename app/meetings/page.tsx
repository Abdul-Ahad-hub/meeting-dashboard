'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ChevronRight, ListChecks, RefreshCw, Search, Users } from 'lucide-react'
import { useMeetings } from '@/lib/hooks'
import { formatDay, formatDuration, formatTime, toneFor } from '@/lib/engagement'
import type { MeetingSummaryDTO } from '@/lib/types'
import { scoreLabel } from '@/components/session-row'
import { Card, Chip, EmptyState, ErrorState, Skeleton, buttonClass } from '@/components/ui'
import { cn } from '@/lib/utils'

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'concluded', label: 'Concluded', test: (m: MeetingSummaryDTO) => m.status === 'concluded' },
  { id: 'active', label: 'Live', test: (m: MeetingSummaryDTO) => m.status === 'active' },
  { id: 'agenda', label: 'With agenda', test: (m: MeetingSummaryDTO) => m.agendaCount > 0 },
  { id: 'no-agenda', label: 'No agenda', test: (m: MeetingSummaryDTO) => m.agendaCount === 0 },
] as const

export default function MeetingsPage() {
  const { data, loading, error, reload } = useMeetings()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')

  const groups = useMemo(() => {
    const test = FILTERS.find((f) => f.id === filter)!.test
    const q = query.trim().toLowerCase()
    const visible = (data ?? []).filter(
      (m) =>
        test(m) &&
        (!q ||
          (m.meetingTitle || '').toLowerCase().includes(q) ||
          m.meetingId.toLowerCase().includes(q)),
    )
    const byDay = new Map<string, MeetingSummaryDTO[]>()
    visible.forEach((m) => {
      const key = formatDay(m.startedAt)
      byDay.set(key, [...(byDay.get(key) ?? []), m])
    })
    return [...byDay.entries()]
  }, [data, query, filter])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-[28px] leading-9 text-ink">Meetings</h1>
          <p className="text-sm text-ink-3">
            Full engagement and attendance reports for every call you hosted.
          </p>
        </div>
        <button
          onClick={reload}
          disabled={loading}
          className={cn(buttonClass('outlined'), 'h-9 px-4 text-xs')}
          aria-label="Refresh meetings"
        >
          <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search by meeting title or code</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by meeting title or code"
            className="focus-ring h-11 w-full rounded-full border border-line-subtle bg-surface pr-4 pl-11 text-sm text-ink placeholder:text-ink-3"
          />
        </label>
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
          role="group"
          aria-label="Filter meetings"
        >
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={cn(
                'focus-ring h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors',
                filter === f.id
                  ? 'border-transparent bg-blue-tonal text-blue-tonal-ink'
                  : 'border-line bg-surface text-ink-2 hover:bg-surface-2',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <Skeleton className="h-72" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          title="No hosted meetings yet"
          body="Click Start analysis as the host in Google Meet to generate a meeting engagement and attendance report."
          action={
            <button onClick={reload} className={buttonClass('tonal')}>
              <RefreshCw className="size-4" /> Check again
            </button>
          }
        />
      ) : groups.length === 0 ? (
        <EmptyState title="No matches" body="Try a different meeting title, code, or filter." />
      ) : (
        groups.map(([day, list]) => (
          <Card key={day} title={day}>
            <div className="-mx-3 divide-y divide-line-subtle">
              {list.map((m) => (
                <Link
                  key={m.id}
                  href={`/meetings/${m.id}`}
                  className="focus-ring group flex items-center gap-4 rounded-2xl px-3 py-3.5 transition-colors hover:bg-surface-2"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-tonal text-blue-tonal-ink">
                    <Users className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-ink">
                        {m.meetingTitle || m.meetingId || 'Untitled meeting'}
                      </span>
                      <span className="rounded-full border border-line-subtle bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-ink-2">
                        {m.meetingId}
                      </span>
                      <Chip tone={m.status === 'active' ? 'good' : 'neutral'} dot={m.status === 'active'}>
                        {m.status === 'active' ? 'Live' : 'Concluded'}
                      </Chip>
                    </span>
                    <span className="mt-1 block truncate text-xs text-ink-3">
                      {formatTime(m.startedAt)} · {formatDuration(m.durationSeconds)} ·{' '}
                      {m.participantCount} participant{m.participantCount === 1 ? '' : 's'}
                      {m.avgAttendance !== null ? ` · ${m.avgAttendance}% avg attendance` : ''}
                    </span>
                  </span>
                  <span className="hidden items-center gap-1.5 rounded-full bg-surface-3 px-2.5 py-1 text-xs text-ink-2 sm:inline-flex">
                    <ListChecks className="size-3.5" />
                    {m.agendaCount > 0 ? `${m.agendaCount} topics` : 'No agenda'}
                  </span>
                  <Chip tone={toneFor(m.avgEngagement)} dot={m.avgEngagement !== null}>
                    {m.avgEngagement === null
                      ? scoreLabel(null)
                      : `${scoreLabel(m.avgEngagement)} · ${m.avgEngagement}%`}
                  </Chip>
                  <ChevronRight className="hidden size-5 text-ink-3 transition-transform group-hover:translate-x-0.5 sm:block" />
                </Link>
              ))}
            </div>
          </Card>
        ))
      )}
    </div>
  )
}
