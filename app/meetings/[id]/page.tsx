'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { use, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CalendarClock,
  Camera,
  Clock,
  Gauge,
  Lightbulb,
  ListChecks,
  RefreshCw,
  TrendingDown,
  UserX,
  Users,
} from 'lucide-react'
import { saveMeetingAgenda } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { formatDate, formatDuration, formatTime, toneFor } from '@/lib/engagement'
import { useMeetingReport } from '@/lib/hooks'
import type { AgendaTopic, MeetingParticipantDTO } from '@/lib/types'
import { AgendaModal } from '@/components/agenda-modal'
import { TopicChart, TrendChart, type ChartPoint } from '@/components/charts'
import { scoreLabel } from '@/components/session-row'
import {
  Card,
  Chip,
  EmptyState,
  ErrorState,
  PageSkeleton,
  Stat,
  TONE_SOLID,
  buttonClass,
} from '@/components/ui'
import { cn } from '@/lib/utils'

const ATTENDANCE_META: Record<
  MeetingParticipantDTO['attendanceStatus'],
  { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' }
> = {
  present: { label: 'Present', tone: 'good' },
  late: { label: 'Late join', tone: 'warn' },
  'left-early': { label: 'Left early', tone: 'warn' },
  partial: { label: 'Partial', tone: 'bad' },
}

export default function MeetingReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { token } = useAuth()
  const { data, loading, error, reload } = useMeetingReport(id)
  const [chartMode, setChartMode] = useState<'topic' | 'time'>('topic')
  const [agendaOpen, setAgendaOpen] = useState(false)
  const [savingAgenda, setSavingAgenda] = useState(false)

  const back = (
    <Link href="/meetings" className={cn(buttonClass('text'), '-ml-3')}>
      <ArrowLeft className="size-4" /> Meetings
    </Link>
  )

  if (loading && !data) return <PageSkeleton />
  if (error) {
    return (
      <div className="space-y-4">
        {back}
        {/not found/i.test(error) ? (
          <EmptyState
            title="Meeting report not found"
            body="Only the host email that started this meeting can view its full report."
          />
        ) : (
          <ErrorState message={error} onRetry={reload} />
        )}
      </div>
    )
  }

  if (!data) {
    return (
      <div className="space-y-4">
        {back}
        <EmptyState title="Meeting not found" body="This meeting does not exist." />
      </div>
    )
  }

  const { meeting, participants, timeline, topicBreakdown, insights } = data
  const hasAgenda = meeting.agendaTopics.length > 0 && topicBreakdown.length > 0
  const effectiveMode = hasAgenda ? chartMode : 'time'

  const timePoints: ChartPoint[] = timeline.map((pt) => ({
    id: String(pt.minute),
    label: pt.label,
    value: pt.avgEngagement,
    title: `Minute ${pt.minute} · ${pt.avgEngagement}% engagement`,
    detail: `${pt.participantCount} participant${pt.participantCount === 1 ? '' : 's'} · ${pt.windowCount} windows`,
  }))

  async function handleSaveAgenda(topics: AgendaTopic[]) {
    if (!token) return
    setSavingAgenda(true)
    try {
      await saveMeetingAgenda(id, topics, token)
      setAgendaOpen(false)
      reload()
    } finally {
      setSavingAgenda(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {back}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAgendaOpen(true)}
              className={cn(buttonClass('tonal'), 'h-9 px-4 text-xs')}
            >
              <ListChecks className="size-3.5" />
              <span>{meeting.agendaTopics.length > 0 ? 'Edit agenda' : 'Define agenda'}</span>
            </button>
            <button
              type="button"
              onClick={reload}
              disabled={loading}
              className={cn(buttonClass('outlined'), 'h-9 px-4 text-xs')}
            >
              <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <h1 className="text-[26px] leading-8 font-medium text-ink">
            {meeting.meetingTitle || meeting.meetingId || 'Untitled meeting'}
          </h1>
          <span className="rounded-full border border-line bg-surface px-3 py-1 font-mono text-xs text-ink-2">
            {meeting.meetingId}
          </span>
          <Chip tone={meeting.status === 'active' ? 'good' : 'neutral'} dot={meeting.status === 'active'}>
            {meeting.status === 'active' ? 'Live' : 'Concluded'}
          </Chip>
          {insights.overallEngagement !== null && (
            <Chip tone={toneFor(insights.overallEngagement)} dot>
              {scoreLabel(insights.overallEngagement)} · {insights.overallEngagement}%
            </Chip>
          )}
        </div>
        <p className="mt-1 text-sm text-ink-3">
          {formatDate(meeting.startedAt)} · {formatTime(meeting.startedAt)}
          {meeting.concludedAt ? ` – ${formatTime(meeting.concludedAt)}` : ''} ·{' '}
          {formatDuration(meeting.durationSeconds)} · Host:{' '}
          {meeting.hostName || meeting.hostEmail || 'You'}
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Overall engagement"
          value={insights.overallEngagement === null ? '–' : `${insights.overallEngagement}%`}
          hint="group average"
          icon={<Gauge className="size-4" />}
        />
        <Stat
          label="Avg. attendance"
          value={insights.avgAttendance === null ? '–' : `${insights.avgAttendance}%`}
          hint={`${participants.length} participant${participants.length === 1 ? '' : 's'}`}
          icon={<Users className="size-4" />}
        />
        <Stat
          label="Meeting duration"
          value={formatDuration(meeting.durationSeconds)}
          hint={meeting.endedForEveryone ? 'ended for everyone' : meeting.status}
          icon={<Clock className="size-4" />}
        />
        <Stat
          label={insights.bestTopic ? 'Top topic' : 'Topics defined'}
          value={insights.bestTopic ? `${insights.bestTopic.avgEngagement}%` : meeting.agendaTopics.length}
          hint={insights.bestTopic ? insights.bestTopic.title : 'optional agenda'}
          icon={<ListChecks className="size-4" />}
        />
      </div>

      {/* Engagement Graph Card: Topic Chart OR Over-Time Fallback + Agenda Tip */}
      <Card
        title={
          effectiveMode === 'topic'
            ? 'Engagement across discussion topics'
            : 'Overall engagement over time'
        }
        subtitle={
          effectiveMode === 'topic'
            ? 'Average participant engagement mapped to your meeting agenda.'
            : 'Minute-by-minute group engagement across all analyzed participants.'
        }
        action={
          hasAgenda ? (
            <div className="inline-flex rounded-full border border-line bg-surface-2 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setChartMode('topic')}
                className={cn(
                  'rounded-full px-3 py-1 font-medium transition-colors',
                  effectiveMode === 'topic'
                    ? 'bg-blue text-blue-on'
                    : 'text-ink-2 hover:text-ink',
                )}
              >
                By topic
              </button>
              <button
                type="button"
                onClick={() => setChartMode('time')}
                className={cn(
                  'rounded-full px-3 py-1 font-medium transition-colors',
                  effectiveMode === 'time'
                    ? 'bg-blue text-blue-on'
                    : 'text-ink-2 hover:text-ink',
                )}
              >
                Over time
              </button>
            </div>
          ) : undefined
        }
      >
        {effectiveMode === 'topic' ? (
          <TopicChart topics={topicBreakdown} />
        ) : timePoints.length > 0 ? (
          <TrendChart points={timePoints} />
        ) : (
          <p className="rounded-2xl bg-surface-2 px-4 py-6 text-center text-sm text-ink-3">
            No analyzed engagement windows were uploaded during this meeting yet.
          </p>
        )}

        {meeting.agendaTopics.length === 0 && (
          <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line-subtle bg-blue-tonal/45 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Lightbulb className="mt-0.5 size-5 shrink-0 text-blue" />
              <div className="text-xs leading-relaxed text-ink-2">
                <p className="text-sm font-medium text-ink">
                  Tip: Map this graph to your meeting topics
                </p>
                <p className="mt-0.5">
                  Next time, click <strong>Define</strong> in the extension before or during your
                  call to open the Agenda Planner (e.g., <em>Orientation 0–10 min, Q&amp;A 10–20 min</em>)
                  — or add topics to this meeting right now.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAgendaOpen(true)}
              className={cn(buttonClass('filled'), 'h-9 shrink-0 px-4 text-xs')}
            >
              Define agenda now
            </button>
          </div>
        )}
      </Card>

      {/* Actionable Host Intelligence */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-ink-3">
            <span>Most engaged</span>
            <Award className="size-4 text-good" />
          </div>
          {insights.mostEngaged ? (
            <>
              <p className="mt-2 truncate text-base font-medium text-ink">
                {insights.mostEngaged.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-ink-3">
                {insights.mostEngaged.email || 'Participant'}
              </p>
              <div className="mt-3">
                <Chip tone="good" dot>
                  {insights.mostEngaged.score}% engagement
                </Chip>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-3">Not enough data</p>
          )}
        </div>

        <div className="card border-bad-border/70 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-ink-3">
            <span>Most un-engaged</span>
            <UserX className="size-4 text-bad" />
          </div>
          {insights.mostUnengaged ? (
            <>
              <p className="mt-2 truncate text-base font-medium text-ink">
                {insights.mostUnengaged.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-ink-3">
                {insights.mostUnengaged.email || 'Participant'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Chip tone={toneFor(insights.mostUnengaged.score)} dot>
                  {insights.mostUnengaged.score}% engagement
                </Chip>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-3">No low-engagement outlier</p>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-ink-3">
            <span>Biggest attention drop</span>
            <TrendingDown className="size-4 text-warn" />
          </div>
          {insights.biggestDrop ? (
            <>
              <p className="mt-2 text-base font-medium text-ink">
                −{insights.biggestDrop.dropPoints} pts
              </p>
              <p className="mt-1 text-xs text-ink-2">
                {insights.biggestDrop.fromLabel} → {insights.biggestDrop.toLabel}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-3">No sharp drops detected</p>
          )}
          {insights.consistency && (
            <p className="mt-2 text-xs text-ink-3">{insights.consistency}</p>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-ink-3">
            <span>Attendance &amp; camera alerts</span>
            <AlertTriangle className="size-4 text-amber-500" />
          </div>
          {insights.attendanceAlerts.length === 0 && insights.cameraAlerts.length === 0 ? (
            <p className="mt-3 text-sm text-good">All participants attended cleanly.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs text-ink-2">
              {[...insights.attendanceAlerts, ...insights.cameraAlerts].slice(0, 3).map((alert) => (
                <li key={alert} className="leading-relaxed">
                  • {alert}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* All Participants Engagement & Attendance Table */}
      <Card
        title="Participants & attendance"
        subtitle="Click any participant with an analyzed session to inspect their individual 10-second timeline."
      >
        {participants.length === 0 ? (
          <p className="rounded-2xl bg-surface-2 px-4 py-6 text-center text-sm text-ink-3">
            No participant attendance records captured for this meeting yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-line-subtle text-xs font-medium text-ink-3">
                  <th className="py-2.5 pr-4">Participant</th>
                  <th className="py-2.5 px-3">Engagement</th>
                  <th className="py-2.5 px-3">Attendance</th>
                  <th className="py-2.5 px-3">Joined / Left</th>
                  <th className="py-2.5 pl-3 text-right">Face visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {participants.map((p) => {
                  const attMeta = ATTENDANCE_META[p.attendanceStatus]
                  const initial = (p.name || 'P').trim().charAt(0).toUpperCase()
                  const content = (
                    <>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-tonal text-xs font-medium text-blue-tonal-ink">
                            {initial}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-medium text-ink">{p.name}</span>
                              {p.role === 'host' && (
                                <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10.5px] font-medium text-ink-2">
                                  Host
                                </span>
                              )}
                            </div>
                            <div className="truncate text-xs text-ink-3">
                              {p.email || 'No email provided'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <Chip tone={toneFor(p.engagementScore)} dot={p.engagementScore !== null}>
                          {p.engagementScore === null
                            ? 'Not analysed'
                            : `${scoreLabel(p.engagementScore)} · ${p.engagementScore}%`}
                        </Chip>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-16 overflow-hidden rounded-full bg-surface-3">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${p.attendancePercent}%`,
                                background: TONE_SOLID[attMeta.tone],
                              }}
                            />
                          </div>
                          <span className="text-xs font-medium text-ink">
                            {p.attendancePercent}%
                          </span>
                          <Chip tone={attMeta.tone}>{attMeta.label}</Chip>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-ink-2">
                        <div className="flex items-center gap-1">
                          <CalendarClock className="size-3.5 text-ink-3" />
                          <span>
                            {formatTime(p.firstJoinedAt)} –{' '}
                            {p.lastLeftAt ? formatTime(p.lastLeftAt) : 'Active'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-ink-3">
                          {formatDuration(p.presentSeconds)}
                          {p.rejoinCount > 1 ? ` · rejoined ${p.rejoinCount - 1}×` : ''}
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right text-xs text-ink-2">
                        <span className="inline-flex items-center gap-1">
                          <Camera className="size-3.5 text-ink-3" />
                          {p.faceVisibility === null ? '–' : `${p.faceVisibility}%`}
                        </span>
                      </td>
                    </>
                  )

                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        if (p.sessionId) {
                          router.push(`/sessions/${p.sessionId}`)
                        }
                      }}
                      className={cn(
                        'transition-colors',
                        p.sessionId && 'cursor-pointer hover:bg-surface-2',
                      )}
                    >
                      {content}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AgendaModal
        open={agendaOpen}
        initialTopics={meeting.agendaTopics}
        meetingDurationSeconds={meeting.durationSeconds}
        saving={savingAgenda}
        onClose={() => setAgendaOpen(false)}
        onSave={handleSaveAgenda}
      />
    </div>
  )
}
