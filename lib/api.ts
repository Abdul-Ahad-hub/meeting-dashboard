import type {
  AgendaTopic,
  AuthUser,
  MeetingReportDTO,
  MeetingSummaryDTO,
  SessionDTO,
  SessionReportDTO,
} from './types'

/** Google Meet Wrapper backend base URL. Override with NEXT_PUBLIC_API_URL (no trailing slash). */
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'https://google-meet-engagement-analysis-wrapper.vercel.app'
).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT'
    token?: string
    body?: unknown
    signal?: AbortSignal
  } = {},
): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError('Could not reach the engagement backend. Check your connection.', 0)
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (typeof body?.message === 'string') message = body.message
      else if (Array.isArray(body?.message)) message = body.message.join('; ')
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(message, res.status)
  }

  return (await res.json()) as T
}

export async function requestOtp(
  email: string,
  name?: string,
): Promise<{ ok: boolean; email: string; expiresInSeconds: number; devCode?: string }> {
  return request('/auth/request-otp', {
    method: 'POST',
    body: { email, ...(name?.trim() ? { name: name.trim() } : {}) },
  })
}

export async function verifyOtp(
  email: string,
  code: string,
): Promise<{ ok: boolean; token: string; expiresAt: number; user: AuthUser }> {
  return request('/auth/verify-otp', {
    method: 'POST',
    body: { email, code },
  })
}

export async function fetchSessions(token: string, signal?: AbortSignal): Promise<SessionDTO[]> {
  const data = await request<{ sessions: SessionDTO[] }>('/engagement/me/sessions', {
    token,
    signal,
  })
  return data.sessions
}

export function fetchSessionReport(
  sessionId: string,
  token: string,
  signal?: AbortSignal,
): Promise<SessionReportDTO> {
  return request<SessionReportDTO>(`/engagement/me/sessions/${sessionId}`, { token, signal })
}

export async function fetchMeetings(
  token: string,
  signal?: AbortSignal,
): Promise<MeetingSummaryDTO[]> {
  const data = await request<{ meetings: MeetingSummaryDTO[] }>('/engagement/me/meetings', {
    token,
    signal,
  })
  return data.meetings
}

export function fetchMeetingReport(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<MeetingReportDTO> {
  return request<MeetingReportDTO>(`/engagement/me/meetings/${id}`, { token, signal })
}

export function saveMeetingAgenda(
  id: string,
  agendaTopics: AgendaTopic[],
  token: string,
): Promise<{ ok: boolean }> {
  return request(`/engagement/me/meetings/${id}/agenda`, {
    method: 'PUT',
    token,
    body: { agendaTopics },
  })
}
