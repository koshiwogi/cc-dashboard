import { Hono } from 'hono'
import { getAllSessions, getSessionDetail } from '../lib/reader.js'
import type { Period, DayGroup } from '../lib/types.js'

const app = new Hono()

// GET /api/sessions?period=week|month|all&q=keyword
// 日付 → プロジェクト → セッション の構造で返す
app.get('/', (c) => {
  const period = (c.req.query('period') ?? 'month') as Period
  const query = c.req.query('q') ?? ''

  const sessions = getAllSessions(period, query)

  // DayGroup に変換
  const dayMap = new Map<string, Map<string, typeof sessions>>()

  for (const session of sessions) {
    const day = session.startedAt.slice(0, 10)

    if (!dayMap.has(day)) dayMap.set(day, new Map())
    const projectMap = dayMap.get(day)!

    if (!projectMap.has(session.projectId)) projectMap.set(session.projectId, [])
    projectMap.get(session.projectId)!.push(session)
  }

  const dayGroups: DayGroup[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, projectMap]) => ({
      date,
      projects: Array.from(projectMap.entries()).map(([_, sessions]) => ({
        id: sessions[0].projectId,
        name: sessions[0].projectName,
        sessions,
      })),
    }))

  return c.json(dayGroups)
})

// GET /api/sessions/:projectId/:sessionId
app.get('/:projectId/:sessionId', (c) => {
  const { projectId, sessionId } = c.req.param()
  const detail = getSessionDetail(projectId, sessionId)

  if (!detail) {
    return c.json({ error: 'Session not found' }, 404)
  }

  return c.json(detail)
})

export default app
