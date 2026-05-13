import { Hono } from 'hono'
import { getStats } from '../lib/reader.js'
import type { Period } from '../lib/types.js'

const app = new Hono()

// GET /api/stats?period=week|month|all
app.get('/', (c) => {
  const period = (c.req.query('period') ?? 'month') as Period
  const stats = getStats(period)
  return c.json(stats)
})

export default app
