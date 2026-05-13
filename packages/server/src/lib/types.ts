// セッション1件
export interface Session {
  id: string
  projectId: string
  projectName: string
  summary: string        // 最初のhuman messageの先頭120文字
  startedAt: string      // ISO8601
  messageCount: number
  tokenCount: number
  model: string | null
}

// Timeline用：日付 → プロジェクト → セッション
export interface ProjectGroup {
  id: string
  name: string
  sessions: Session[]
}

export interface DayGroup {
  date: string           // "2025-05-12"
  projects: ProjectGroup[]
}

// Session Detail用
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

// Stats用
export interface Stats {
  totalProjects: number
  totalSessions: number
  totalTokens: number
  weeklyActivity: { date: string; count: number }[]
  topProjects: { name: string; sessionCount: number }[]
}

// 期間フィルター
export type Period = 'week' | 'month' | 'all'

// /api/status のレスポンス
export interface StatusResponse {
  ok: boolean
  claudeDir: string
  exists: boolean
}
