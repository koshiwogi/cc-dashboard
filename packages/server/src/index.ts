import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { getClaudeDir } from './lib/reader.js'
import sessionsRoute from './routes/sessions.js'
import statsRoute from './routes/stats.js'
import fs from 'node:fs'

const app = new Hono()
const PORT = 3333

// Vite dev server からのリクエストを許可
app.use('*', cors({ origin: ['http://localhost:5173', 'http://localhost:5174'] }))

// ステータス確認
app.get('/api/status', (c) => {
  const claudeDir = getClaudeDir()
  return c.json({
    ok: true,
    claudeDir,
    exists: fs.existsSync(claudeDir),
  })
})

app.route('/api/sessions', sessionsRoute)
app.route('/api/stats', statsRoute)

serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`\n🤖 cc-dashboard server`)
  console.log(`   http://localhost:${PORT}\n`)
})
