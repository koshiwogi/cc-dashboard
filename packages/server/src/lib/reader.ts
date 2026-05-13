import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import type { Session, Message, SessionDetail, Stats, Period } from './types.js'

// ── パス ──────────────────────────────────────────────────────────────────────
export function getClaudeDir(): string {
  return path.join(os.homedir(), '.claude')
}

function getProjectsDir(): string {
  return path.join(getClaudeDir(), 'projects')
}

// ── ファイル走査 ───────────────────────────────────────────────────────────────
function walkFiles(dir: string, ext: string): string[] {
  if (!fs.existsSync(dir)) return []
  const results: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) results.push(...walkFiles(full, ext))
    else if (entry.name.endsWith(ext)) results.push(full)
  }
  return results
}

// ── JSONL パーサー ─────────────────────────────────────────────────────────────
interface RawMessage {
  role?: string
  type?: string
  content?: unknown
  message?: { content?: unknown; model?: string }
  usage?: { input_tokens?: number; output_tokens?: number }
  timestamp?: string
  created_at?: string
  model?: string
}

function parseJsonlFile(filePath: string): RawMessage[] {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8').trim()
    const lines = raw.split('\n').filter(Boolean)
    const messages: RawMessage[] = []
    for (const line of lines) {
      try { messages.push(JSON.parse(line)) } catch { /* skip */ }
    }
    return messages
  } catch {
    return []
  }
}

// ── content を文字列に変換 ─────────────────────────────────────────────────────
function extractText(content: unknown): string {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .filter((b): b is { type: string; text: string } => b?.type === 'text')
      .map(b => b.text)
      .join('\n')
  }
  return ''
}

// ── プロジェクト名のデコード ────────────────────────────────────────────────────
// ~/.claude/projects/ 以下のディレクトリ名は絶対パスをエンコードしたもの
// 例: "-Users-you-projects-my-app" → "my-app"
function decodeProjectName(dirName: string): string {
  const decoded = dirName.replace(/-/g, '/').replace(/^\//, '')
  const parts = decoded.split('/')
  return parts[parts.length - 1] || dirName
}

// ── セッションファイル1つ → Session ──────────────────────────────────────────
function parseSession(
  filePath: string,
  projectId: string,
  projectName: string
): Session | null {
  const messages = parseJsonlFile(filePath)
  if (!messages.length) return null

  const sessionId = path.basename(filePath, path.extname(filePath))
  let firstTimestamp: Date | null = null
  let totalTokens = 0
  let model: string | null = null
  let summary = ''

  for (const msg of messages) {
    // タイムスタンプ
    const tsStr = msg.timestamp ?? msg.created_at
    if (tsStr) {
      const d = new Date(tsStr)
      if (!isNaN(d.getTime())) {
        if (!firstTimestamp || d < firstTimestamp) firstTimestamp = d
      }
    }

    // トークン集計
    if (msg.usage) {
      totalTokens += (msg.usage.input_tokens ?? 0) + (msg.usage.output_tokens ?? 0)
    }

    // モデル
    if (!model) model = msg.model ?? msg.message?.model ?? null

    // 要約：最初のhuman messageの先頭120文字
    if (!summary) {
      const role = msg.role ?? msg.type
      if (role === 'human' || role === 'user') {
        const text = extractText(msg.content).trim()
        if (text.length > 10) summary = text.slice(0, 120)
      }
    }
  }

  if (!summary) summary = sessionId

  return {
    id: sessionId,
    projectId,
    projectName,
    summary,
    startedAt: (firstTimestamp ?? new Date()).toISOString(),
    messageCount: messages.length,
    tokenCount: totalTokens,
    model,
  }
}

// ── 期間フィルター ─────────────────────────────────────────────────────────────
function isWithinPeriod(isoDate: string, period: Period): boolean {
  if (period === 'all') return true
  const diffDays = (Date.now() - new Date(isoDate).getTime()) / (1000 * 60 * 60 * 24)
  return period === 'week' ? diffDays <= 7 : diffDays <= 30
}

// ── 全セッション取得 ───────────────────────────────────────────────────────────
export function getAllSessions(period: Period, query = ''): Session[] {
  const projectsDir = getProjectsDir()
  if (!fs.existsSync(projectsDir)) return []

  const sessions: Session[] = []

  for (const entry of fs.readdirSync(projectsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue

    const projectDir = path.join(projectsDir, entry.name)
    const projectName = decodeProjectName(entry.name)
    const files = [
      ...walkFiles(projectDir, '.jsonl'),
      ...walkFiles(projectDir, '.json'),
    ]

    for (const file of files) {
      const session = parseSession(file, entry.name, projectName)
      if (!session) continue
      if (!isWithinPeriod(session.startedAt, period)) continue
      if (query) {
        const q = query.toLowerCase()
        const hit = session.summary.toLowerCase().includes(q)
          || session.projectName.toLowerCase().includes(q)
        if (!hit) continue
      }
      sessions.push(session)
    }
  }

  return sessions.sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  )
}

// ── セッション詳細取得 ─────────────────────────────────────────────────────────
export function getSessionDetail(
  projectId: string,
  sessionId: string
): SessionDetail | null {
  const projectDir = path.join(getProjectsDir(), projectId)

  // .jsonl → .json の順で探す
  let filePath = path.join(projectDir, `${sessionId}.jsonl`)
  if (!fs.existsSync(filePath)) {
    filePath = path.join(projectDir, `${sessionId}.json`)
  }
  if (!fs.existsSync(filePath)) {
    const found = [
      ...walkFiles(projectDir, '.jsonl'),
      ...walkFiles(projectDir, '.json'),
    ].find(f => path.basename(f, path.extname(f)) === sessionId)
    if (!found) return null
    filePath = found
  }

  const rawMessages = parseJsonlFile(filePath)
  const base = parseSession(filePath, projectId, decodeProjectName(projectId))
  if (!base) return null

  // Message型に変換
  const messages: Message[] = rawMessages
    .map((msg): Message | null => {
      const role = msg.role ?? msg.type ?? 'unknown'
      const content = extractText(msg.content ?? msg.message?.content)
      if (!content.trim()) return null
      return {
        role: role === 'human' || role === 'user' ? 'user'
          : role === 'assistant' ? 'assistant'
          : role === 'system' ? 'system'
          : 'unknown',
        content,
        timestamp: msg.timestamp ?? msg.created_at ?? null,
      }
    })
    .filter((m): m is Message => m !== null)

  // 同プロジェクト内の前後セッション
  const allInProject = getAllSessions('all')
    .filter(s => s.projectId === projectId)
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())

  const idx = allInProject.findIndex(s => s.id === sessionId)
  const prevSessionId = idx > 0 ? allInProject[idx - 1].id : null
  const nextSessionId = idx < allInProject.length - 1 ? allInProject[idx + 1].id : null

  return { ...base, messages, prevSessionId, nextSessionId }
}

// ── Stats集計 ─────────────────────────────────────────────────────────────────
export function getStats(period: Period): Stats {
  const projectsDir = getProjectsDir()

  if (!fs.existsSync(projectsDir)) {
    return { totalProjects: 0, totalSessions: 0, totalTokens: 0, weeklyActivity: [], topProjects: [] }
  }

  const sessions = getAllSessions(period)
  const projectMap = new Map<string, number>()
  const dayMap = new Map<string, number>()
  let totalTokens = 0

  for (const s of sessions) {
    totalTokens += s.tokenCount
    projectMap.set(s.projectName, (projectMap.get(s.projectName) ?? 0) + 1)
    const day = s.startedAt.slice(0, 10)
    dayMap.set(day, (dayMap.get(day) ?? 0) + 1)
  }

  // 直近364日（52週）の日別アクティビティ
  const weeklyActivity = Array.from({ length: 364 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (363 - i))
    const date = d.toISOString().slice(0, 10)
    return { date, count: dayMap.get(date) ?? 0 }
  })

  const topProjects = Array.from(projectMap.entries())
    .map(([name, sessionCount]) => ({ name, sessionCount }))
    .sort((a, b) => b.sessionCount - a.sessionCount)
    .slice(0, 10)

  const totalProjects = fs.readdirSync(projectsDir, { withFileTypes: true })
    .filter(e => e.isDirectory()).length

  return {
    totalProjects,
    totalSessions: sessions.length,
    totalTokens,
    weeklyActivity,
    topProjects,
  }
}
