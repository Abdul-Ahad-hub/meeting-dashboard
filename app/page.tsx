'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Activity, CalendarClock, Clock, ListChecks, RefreshCw, Users, Video } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useMeetings, useSessions } from '@/lib/hooks'
import {
  formatDate,
  formatDay,
  formatDuration,
  formatTime,
  meetingLabel,
  sessionDurationSeconds,
  sessionScore,
  toneFor,
} from '@/lib/engagement'
import type { MeetingSummaryDTO } from '@/lib/types'
import { TrendChart, type ChartPoint } from '@/components/charts'
import { SessionRow, scoreLabel } from '@/components/session-row'
import {
  Card,
  Chip,
  EmptyState,
  ErrorState,
  PageSkeleton,
  Stat,
  buttonClass,
} from '@/components/ui'
import { cn } from '@/lib/utils'

const average = (nums: number[]) =>
  nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null

function meetingTitleLabel(m: MeetingSummaryDTO): string {
  return m.meetingTitle || m.meetingId || 'Untitled meeting'
}

function buildHostInsights(meetings: MeetingSummaryDTO[]): string[] {
  const insights: string[] = []
  const noAgenda = meetings.filter((m) => m.agendaCount === 0).length
  if (noAgenda > 0) {
    insights.push(
      `${noAgenda} of your ${meetings.length} meeting${meetings.length === 1 ? '' : 's'} had no agenda topics defined. Click "Define agenda" in the extension or inside any report to track engagement per discussion topic.`,
    )
  }
  const scored = meetings.filter((m) => m.avgEngagement !== null)
  if (scored.length >= 2) {
    const chrono = [...scored].sort((a, b) => +new Date(a.startedAt) - +new Date(b.startedAt))
    const recent = average(chrono.slice(-3).map((m) => m.avgEngagement!))!
    const earlier = chrono.slice(0, -3).map((m) => m.avgEngagement!)
    if (earlier.length) {
      const diff = recent - average(earlier)!
      if (Math.abs(diff) >= 3) {
        insights.push(
          `Your last ${Math.min(3, chrono.length)} hosted meetings are ${Math.abs(diff)} points ${diff > 0 ? 'higher' : 'lower'} than your earlier average.`,
        )
      }
    }
  }
  const attScores = meetings.map((m) => m.avgAttendance).filter((n): n is number => n !== null)
  const avgAtt = average(attScores)
  if (avgAtt !== null && avgAtt < 80) {
    insights.push(
      `Average participant attendance across meetings is ${avgAtt}%. Open any meeting report to see late joiners and early leavers.`,
    )
  }
  return insights
}

export default function OverviewPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { data: meetings, loading: mLoading, error: mError, reload: reloadMeetings } = useMeetings()
  const { data: sessions, loading: sLoading, error: sError, reload: reloadSessions } = useSessions()

  const loading = mLoading || sLoading
  const error = mError || sError
  const reload = () => {
    reloadMeetings()
    reloadSessions()
  }

  if (loading && !meetings && !sessions) return <PageSkeleton />
  if (error && !meetings && !sessions) return <ErrorState message={error} onRetry={reload} />

  const hasMeetings = (meetings?.length ?? 0) > 0
  const hasSessions = (sessions?.length ?? 0) > 0
  const first = user?.name?.split(' ')[0] || 'there'

  if (!hasMeetings && !hasSessions) {
    return (
      <EmptyState
        title="No hosted meetings yet"
        body="Join a Google Meet call as host and click Start analysis in the extension. Once concluded, full participant engagement and attendance reports appear here."
        action={
          <button onClick={reload} className={buttonClass('tonal')}>
            <RefreshCw className="size-4" /> Check again
          </button>
        }
      />
    )
  }

  // Host-first overview when meetings exist
  if (hasMeetings && meetings) {
    const chrono = [...meetings].sort((a, b) => +new Date(a.startedAt) - +new Date(b.startedAt))
    const engScores = chrono.map((m) => m.avgEngagement).filter((n): n is number => n !== null)
    const attScores = chrono.map((m) => m.avgAttendance).filter((n): n is number => n !== null)
    const totalParticipants = meetings.reduce((sum, m) => sum + m.participantCount, 0)
    const avgEng = average(engScores)
    const avgAtt = average(attScores)

    const points: ChartPoint[] = chrono.slice(-30).map((m) => ({
      id: m.id,
      label: new Date(m.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      value: m.avgEngagement,
      title: `${meetingTitleLabel(m)} · ${m.avgEngagement ?? '–'}`,
      detail: `${formatDate(m.startedAt)} · ${m.participantCount} participant${m.participantCount === 1 ? '' : 's'}`,
    }))

    const insights = buildHostInsights(meetings)

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            <h1 className="text-[28px] leading-9 text-ink">Hi {first}</h1>
            <p className="text-sm text-ink-3">
              Host overview across your analyzed Google Meet calls.
            </p>
          </div>
          <button
            onClick={reload}
            disabled={loading}
            className={cn(buttonClass('outlined'), 'h-9 px-4 text-xs')}
            aria-label="Refresh overview"
          >
            <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="Hosted meetings"
            value={meetings.length}
            hint={`since ${formatDay(chrono[0].startedAt)}`}
            icon={<Video className="size-4" />}
          />
          <Stat
            label="Avg. engagement"
            value={avgEng === null ? '–' : `${avgEng}%`}
            hint="across meetings"
            icon={<Activity className="size-4" />}
          />
          <Stat
            label="Avg. attendance"
            value={avgAtt === null ? '–' : `${avgAtt}%`}
            hint="join to conclude"
            icon={<CalendarClock className="size-4" />}
          />
          <Stat
            label="Participants"
            value={totalParticipants}
            hint="total tracked attendees"
            icon={<Users className="size-4" />}
          />
        </div>

        <Card
          title="Group engagement trend"
          subtitle="Overall meeting engagement over your recent calls. Click a point to open its report."
        >
          <TrendChart points={points} onSelect={(id) => router.push(`/meetings/${id}`)} />
        </Card>

        {insights.length > 0 && (
          <Card title="Host highlights">
            <ul className="space-y-2 text-sm text-ink-2">
              {insights.map((t) => (
                <li key={t} className="flex gap-3 rounded-2xl bg-surface-2 px-4 py-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-blue" />
                  {t}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card
          title="Recent hosted meetings"
          action={
            <Link href="/meetings" className={buttonClass('text')}>
              View all
            </Link>
          }
        >
          <div className="-mx-3 divide-y divide-line-subtle">
            {meetings.slice(0, 5).map((m) => (
              <Link
                key={m.id}
                href={`/meetings/${m.id}`}
                className="focus-ring flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors hover:bg-surface-2"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-tonal text-blue-tonal-ink">
                  <Users className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium text-ink">
                      {meetingTitleLabel(m)}
                    </span>
                    <span className="rounded-full border border-line-subtle bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-ink-2">
                      {m.meetingId}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-ink-3">
                    {formatTime(m.startedAt)} · {formatDuration(m.durationSeconds)} ·{' '}
                    {m.participantCount} participant{m.participantCount === 1 ? '' : 's'}
                    {m.avgAttendance !== null ? ` · ${m.avgAttendance}% attendance` : ''}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  {m.agendaCount > 0 && (
                    <span className="hidden items-center gap-1 rounded-full bg-surface-3 px-2.5 py-1 text-[11px] text-ink-2 sm:inline-flex">
                      <ListChecks className="size-3" /> {m.agendaCount} topics
                    </span>
                  )}
                  <Chip tone={toneFor(m.avgEngagement)} dot={m.avgEngagement !== null}>
                    {m.avgEngagement === null
                      ? scoreLabel(null)
                      : `${scoreLabel(m.avgEngagement)} · ${m.avgEngagement}`}
                  </Chip>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    )
  }

  // Fallback to individual sessions if only direct session records exist
  const list = sessions ?? []
  const chrono = [...list].sort((a, b) => +new Date(a.savedAt) - +new Date(b.savedAt))
  const scores = chrono.map(sessionScore).filter((n): n is number => n !== null)
  const totalSeconds = list.reduce((s, x) => s + sessionDurationSeconds(x), 0)
  const avg = average(scores)
  const points: ChartPoint[] = chrono.slice(-30).map((s) => {
    const score = sessionScore(s)
    return {
      id: s.sessionId,
      label: new Date(s.savedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      value: score,
      title: `${meetingLabel(s)} · ${score ?? '–'}`,
      detail: formatDate(s.savedAt),
    }
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-[28px] leading-9 text-ink">Hi {first}</h1>
          <p className="text-sm text-ink-3">Your recorded Google Meet sessions.</p>
        </div>
        <button
          onClick={reload}
          disabled={loading}
          className={cn(buttonClass('outlined'), 'h-9 px-4 text-xs')}
        >
          <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Sessions" value={list.length} icon={<Video className="size-4" />} />
        <Stat
          label="Avg. engagement"
          value={avg === null ? '–' : avg}
          hint="out of 100"
          icon={<Activity className="size-4" />}
        />
        <Stat
          label="Time analysed"
          value={formatDuration(totalSeconds)}
          icon={<Clock className="size-4" />}
        />
      </div>

      <Card title="Engagement trend">
        <TrendChart points={points} onSelect={(id) => router.push(`/sessions/${id}`)} />
      </Card>

      <Card
        title="Recent sessions"
        action={
          <Link href="/sessions" className={buttonClass('text')}>
            View all
          </Link>
        }
      >
        <div className="-mx-3 divide-y divide-line-subtle">
          {list.slice(0, 5).map((s) => (
            <SessionRow key={s.sessionId} session={s} />
          ))}
        </div>
      </Card>
    </div>
  )
}
