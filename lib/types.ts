/** Shapes returned by the Google Meet Wrapper backend (`/auth/*`, `/engagement/me/*`). */

export type AgendaTopic = {
  id?: string
  title: string
  startMin: number
  endMin: number
}

export type SessionDTO = {
  sessionId: string
  meetingRecordId?: string | null
  meetingId: string | null
  meetingTitle?: string | null
  userEmail: string | null
  userName: string | null
  userId: string | null
  role: string | null
  endReason: string | null
  startedAt: string | null
  savedAt: string
  framesCaptured: number
  framesWithFace: number
  framesCenterCrop: number
  avgFrameMs: number
  maxFrameMs: number
  windowsSent: number
  windowsUnsent: number
  windowsStored: number
  windowsInferred: number
  avgEngagementScore: number | null
  dominantLabel: string | null
  createdAt: string
  updatedAt: string
}

export type RecordDTO = {
  id: string
  sessionId: string
  meetingId: string | null
  userEmail: string | null
  userName: string | null
  windowIndex: number
  engagementScore: number | null
  engagementLabel: string
  status: 'inferred' | 'skipped' | 'pending' | 'failed' | string
  skipReason: string | null
  framesFilled: number
  faceFrames: number
  partial: boolean
  startTime: string
  endTime: string
  createdAt?: string
}

export type SessionReportDTO = {
  session: SessionDTO | null
  records: RecordDTO[]
}

export type WindowState = 'engaged' | 'not-engaged' | 'no-face' | 'pending' | 'failed'

export type Window = {
  index: number
  start: Date
  end: Date
  state: WindowState
  value: number | null
  faceFrames: number
  framesFilled: number
  partial: boolean
  skipReason: string | null
}

export type AuthUser = {
  email: string
  name: string
  picture?: string
}

export type MeetingSummaryDTO = {
  id: string
  meetingId: string
  meetingTitle: string | null
  hostEmail: string | null
  hostName: string | null
  status: 'active' | 'concluded'
  startedAt: string
  concludedAt: string | null
  endedForEveryone: boolean
  durationSeconds: number
  participantCount: number
  avgEngagement: number | null
  avgAttendance: number | null
  agendaCount: number
}

export type ParticipantAttendanceIntervalDTO = {
  joinedAt: string
  leftAt: string | null
  leaveReason: string | null
}

export type MeetingParticipantDTO = {
  id: string
  name: string
  email: string | null
  role: string
  sessionId: string | null
  engagementScore: number | null
  engagedWindows: number
  notEngagedWindows: number
  noFaceWindows: number
  faceVisibility: number | null
  firstJoinedAt: string
  lastLeftAt: string | null
  rejoinCount: number
  presentSeconds: number
  attendancePercent: number
  attendanceStatus: 'present' | 'late' | 'left-early' | 'partial'
  intervals: ParticipantAttendanceIntervalDTO[]
}

export type MeetingTimelinePointDTO = {
  minute: number
  label: string
  avgEngagement: number
  participantCount: number
  engagedCount: number
  windowCount: number
}

export type TopicBreakdownDTO = {
  id: string
  title: string
  startMin: number
  endMin: number
  avgEngagement: number | null
  engagedShare: number | null
  windowCount: number
  participantCount: number
}

export type MeetingInsightsDTO = {
  overallEngagement: number | null
  avgAttendance: number | null
  mostEngaged: { name: string; email: string | null; score: number; attendancePercent: number } | null
  mostUnengaged: { name: string; email: string | null; score: number; attendancePercent: number } | null
  bestTopic: { title: string; startMin: number; endMin: number; avgEngagement: number } | null
  lowestTopic: { title: string; startMin: number; endMin: number; avgEngagement: number } | null
  biggestDrop: { fromLabel: string; toLabel: string; dropPoints: number } | null
  attendanceAlerts: string[]
  cameraAlerts: string[]
  consistency: string | null
}

export type MeetingReportDTO = {
  meeting: {
    id: string
    meetingId: string
    meetingTitle: string | null
    hostEmail: string | null
    hostName: string | null
    status: 'active' | 'concluded'
    startedAt: string
    concludedAt: string | null
    endedForEveryone: boolean
    durationSeconds: number
    agendaTopics: AgendaTopic[]
  }
  participants: MeetingParticipantDTO[]
  timeline: MeetingTimelinePointDTO[]
  topicBreakdown: TopicBreakdownDTO[]
  insights: MeetingInsightsDTO
}
