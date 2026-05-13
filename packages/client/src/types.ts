export type Period = 'week' | 'month' | 'all'

export interface Session {
  id: string
  projectId: string
  projectName: string
  summary: string
  startedAt: string
  messageCount: number
  tokenCount: number
  model: string | null
}

export interface ProjectGroup {
  id: string
  name: string
  sessions: Session[]
}

export interface DayGroup {
  date: string
  projects: ProjectGroup[]
}

export interface Message {
  role: 'user' | 'assistant' | 'system' | 'unknown'
  content: string
  timestamp: string | null
}

export interface SessionDetail extends Session {
  messages: Message[]
  prevSessionId: string | null
  nextSessionId: string | null
}

export interface Stats {
  totalProjects: number
  totalSessions: number
  totalTokens: number
  weeklyActivity: { date: string; count: number }[]
  topProjects: { name: string; sessionCount: number }[]
}

export interface StatusResponse {
  ok: boolean
  claudeDir: string
  exists: boolean
}
