'use client'

import { useEffect, useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import type { AgendaTopic } from '@/lib/types'
import { buttonClass } from './ui'

const TEMPLATES: Record<string, AgendaTopic[]> = {
  'Orientation & Onboarding': [
    { title: 'Orientation', startMin: 0, endMin: 10 },
    { title: 'Company values & goals', startMin: 10, endMin: 25 },
    { title: 'Q&A', startMin: 25, endMin: 35 },
  ],
  Standup: [
    { title: 'Check-in & blockers', startMin: 0, endMin: 5 },
    { title: 'Sprint updates', startMin: 5, endMin: 15 },
    { title: 'Next steps', startMin: 15, endMin: 20 },
  ],
  'All-Hands': [
    { title: 'Welcome & updates', startMin: 0, endMin: 10 },
    { title: 'Key metrics & demo', startMin: 10, endMin: 25 },
    { title: 'Open Q&A', startMin: 25, endMin: 40 },
  ],
  'Workshop / Lecture': [
    { title: 'Intro & context', startMin: 0, endMin: 10 },
    { title: 'Deep dive', startMin: 10, endMin: 35 },
    { title: 'Discussion & Q&A', startMin: 35, endMin: 50 },
  ],
}

const SEGMENT_COLORS = ['#1a73e8', '#1e8e3e', '#e37400', '#9334e6', '#00897b', '#d93025']
const QUICK_CHIPS = ['Orientation', 'Intro', 'Demo', 'Discussion', 'Q&A', 'Wrap-up']

function round1(n: number) {
  return Math.round(n * 10) / 10
}

function fmtMin(n: number) {
  const r = round1(Number(n) || 0)
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}

export function AgendaModal({
  open,
  initialTopics,
  meetingDurationSeconds,
  saving,
  onClose,
  onSave,
}: {
  open: boolean
  initialTopics: AgendaTopic[]
  meetingDurationSeconds?: number
  saving: boolean
  onClose: () => void
  onSave: (topics: AgendaTopic[]) => Promise<void> | void
}) {
  const [topics, setTopics] = useState<AgendaTopic[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setTopics(initialTopics.map((t) => ({ ...t })))
      setError(null)
    }
  }, [open, initialTopics])

  if (!open) return null

  const totalSpan = Math.max(
    1,
    topics.reduce((sum, t) => sum + Math.max(0.5, (Number(t.endMin) || 0) - (Number(t.startMin) || 0)), 0),
  )

  const durationMinsText =
    meetingDurationSeconds && meetingDurationSeconds > 0
      ? meetingDurationSeconds >= 60
        ? `${round1(meetingDurationSeconds / 60)} min`
        : '< 1 min'
      : null

  function addTopic(title = '') {
    const lastEnd = topics.length ? round1(Number(topics[topics.length - 1].endMin) || 0) : 0
    setTopics([...topics, { title, startMin: lastEnd, endMin: round1(lastEnd + 10) }])
  }

  async function handleSave() {
    for (const t of topics) {
      if (!t.title.trim()) {
        setError('Give every topic a short title, or remove blank rows.')
        return
      }
      if (t.endMin <= t.startMin) {
        setError(`"${t.title}" must end after its start minute.`)
        return
      }
    }
    setError(null)
    await onSave(
      topics.map((t) => ({
        ...(t.id ? { id: t.id } : {}),
        title: t.title.trim(),
        startMin: round1(Math.max(0, Number(t.startMin) || 0)),
        endMin: round1(Math.max(0.1, Number(t.endMin) || 0.1)),
      })),
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Define meeting agenda"
    >
      <div className="card w-full max-w-2xl p-6 shadow-[var(--shadow)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium text-ink">Meeting agenda</h2>
            <p className="mt-0.5 text-xs text-ink-3">
              Map minutes of your call to discussion topics. Optional — leave empty for a plain
              over-time chart.
            </p>
            {durationMinsText && (
              <p className="mt-1 inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-ink-2">
                Recorded call length: {durationMinsText} — minutes count from when analysis started.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring grid size-8 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* 1-Click Templates */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-3">Templates:</span>
          {Object.entries(TEMPLATES).map(([label, preset]) => (
            <button
              key={label}
              type="button"
              onClick={() => setTopics(preset.map((t) => ({ ...t })))}
              className="focus-ring rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-ink-2 hover:bg-blue-tonal hover:text-blue-tonal-ink"
            >
              {label}
            </button>
          ))}
        </div>

        {/* Proportional Timeline Preview */}
        {topics.length > 0 && (
          <div className="mt-4 rounded-2xl border border-line-subtle bg-surface-2 p-3">
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-surface-3">
              {topics.map((t, i) => {
                const span = Math.max(0.5, (Number(t.endMin) || 0) - (Number(t.startMin) || 0))
                return (
                  <div
                    key={i}
                    title={`${t.title || 'Untitled'} (${fmtMin(t.startMin)}–${fmtMin(t.endMin)} min)`}
                    className="first:rounded-l-full last:rounded-r-full"
                    style={{
                      width: `${(span / totalSpan) * 100}%`,
                      background: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                    }}
                  />
                )
              })}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
              {topics.map((t, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-2">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                  />
                  <span className="font-medium text-ink">{t.title || 'Untitled'}</span>
                  <span className="font-mono text-ink-3">
                    {fmtMin(t.startMin)}–{fmtMin(t.endMin)}m
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Topic Rows */}
        {topics.length > 0 && (
          <div className="mt-4 grid grid-cols-[1fr_72px_72px_58px_32px] items-center gap-2 px-1 text-[11px] font-medium text-ink-3">
            <span>Topic</span>
            <span className="text-center">From (min)</span>
            <span className="text-center">To (min)</span>
            <span className="text-center">Duration</span>
            <span aria-hidden="true" />
          </div>
        )}

        <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
          {topics.length === 0 ? (
            <p className="rounded-2xl bg-surface-2 px-4 py-5 text-center text-xs text-ink-3">
              No topics yet. Pick a template above or click a quick-add chip below.
            </p>
          ) : (
            topics.map((t, i) => {
              const dur = round1((Number(t.endMin) || 0) - (Number(t.startMin) || 0))
              return (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_72px_72px_58px_32px] items-center gap-2"
                >
                  <input
                    type="text"
                    value={t.title}
                    onChange={(e) => {
                      const next = [...topics]
                      next[i] = { ...t, title: e.target.value }
                      setTopics(next)
                    }}
                    placeholder="Topic title (e.g. Orientation)"
                    className="focus-ring h-9 rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={t.startMin}
                    aria-label="Start minute"
                    onChange={(e) => {
                      const next = [...topics]
                      next[i] = { ...t, startMin: Math.max(0, Number(e.target.value) || 0) }
                      setTopics(next)
                    }}
                    className="focus-ring h-9 rounded-xl border border-line bg-surface px-2 text-center text-sm text-ink"
                  />
                  <input
                    type="number"
                    min={0.1}
                    step="any"
                    value={t.endMin}
                    aria-label="End minute"
                    onChange={(e) => {
                      const next = [...topics]
                      next[i] = { ...t, endMin: Math.max(0.1, Number(e.target.value) || 0.1) }
                      setTopics(next)
                    }}
                    className="focus-ring h-9 rounded-xl border border-line bg-surface px-2 text-center text-sm text-ink"
                  />
                  <span className="text-center font-mono text-xs text-ink-2">
                    {dur > 0 ? `${fmtMin(dur)}m` : '–'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTopics(topics.filter((_, idx) => idx !== i))}
                    className="focus-ring grid size-8 place-items-center rounded-full text-ink-3 hover:bg-bad-tonal hover:text-bad"
                    aria-label="Remove topic"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              )
            })
          )}
        </div>

        {/* Quick-Add Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => addTopic(chip)}
              className="focus-ring inline-flex items-center gap-1 rounded-full border border-line-subtle bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-blue-tonal hover:text-blue-tonal-ink"
            >
              <Plus className="size-3" /> {chip}
            </button>
          ))}
          <button
            type="button"
            onClick={() => addTopic('')}
            className="focus-ring inline-flex items-center gap-1 rounded-full border border-dashed border-line px-2.5 py-1 text-xs font-medium text-blue hover:bg-blue-tonal/40"
          >
            <Plus className="size-3" /> Custom
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-bad-border bg-bad-tonal px-3 py-2 text-xs text-bad">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonClass('outlined')}>
            Cancel
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className={buttonClass('filled')}>
            {saving ? 'Saving…' : 'Save agenda'}
          </button>
        </div>
      </div>
    </div>
  )
}
