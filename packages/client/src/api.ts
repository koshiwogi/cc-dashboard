import type {
  StatusResponse,
  DayGroup,
  SessionDetail,
  Stats,
  Period,
} from './types.js'

const BASE = 'http://localhost:3333/api'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path)
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${path}`)
  return res.json() as Promise<T>
}

export const api = {
  status(): Promise<StatusResponse> {
    return get('/status')
  },

  sessions(period: Period, query = ''): Promise<DayGroup[]> {
    const params = new URLSearchParams({ period })
    if (query) params.set('q', query)
    return get(`/sessions?${params}`)
  },

  sessionDetail(projectId: string, sessionId: string): Promise<SessionDetail> {
    return get(`/sessions/${encodeURIComponent(projectId)}/${encodeURIComponent(sessionId)}`)
  },

  stats(period: Period): Promise<Stats> {
    return get(`/stats?period=${period}`)
  },
}
