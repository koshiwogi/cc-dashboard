import { router } from './components/router.js'
import { renderTimeline, bindTimelineEvents } from './pages/timeline.js'
import { renderDetail, bindDetailEvents } from './pages/detail.js'
import { renderStats, bindStatsEvents } from './pages/stats.js'
import { api } from './api.js'
import './style.css'

const appEl = document.getElementById('app')!

async function navigate(): Promise<void> {
  const route = router.get()

  if (route.page === 'timeline') {
    appEl.innerHTML = await renderTimeline()
    bindTimelineEvents()
  } else if (route.page === 'detail') {
    appEl.innerHTML = await renderDetail(route.projectId, route.sessionId)
    bindDetailEvents()
  } else if (route.page === 'stats') {
    appEl.innerHTML = await renderStats()
    bindStatsEvents()
  }
}

async function boot(): Promise<void> {
  appEl.innerHTML = `
    <div class="loading-screen">
      <div class="loading-dot"></div>
    </div>
  `

  try {
    const status = await api.status()

    if (!status.exists) {
      appEl.innerHTML = `
        <div class="error-screen">
          <i class="ti ti-folder-off"></i>
          <h2>~/.claude が見つかりません</h2>
          <p>Claude Code を一度使うとデータが生成されます</p>
          <code>${status.claudeDir}</code>
        </div>
      `
      return
    }
  } catch {
    appEl.innerHTML = `
      <div class="error-screen">
        <i class="ti ti-server-off"></i>
        <h2>サーバーに接続できません</h2>
        <p>サーバーを起動してください</p>
        <code>npm run dev</code>
      </div>
    `
    return
  }

  router.onChange(navigate)
  await navigate()
}

boot()
