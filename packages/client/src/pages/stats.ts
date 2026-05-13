import { api } from '../api.js'
import { renderSidebar, bindSidebarEvents } from '../components/sidebar.js'
import { fmtTokens, esc } from '../utils.js'
import type { Period, Stats } from '../types.js'

let currentPeriod: Period = 'month'

export async function renderStats(): Promise<string> {
  return `
    <div class="shell">
      ${renderSidebar('stats')}
      <main class="main" id="main-content">
        ${await buildMain()}
      </main>
    </div>
  `
}

async function buildMain(): Promise<string> {
  const stats = await api.stats(currentPeriod).catch((): Stats => ({
    totalProjects: 0,
    totalSessions: 0,
    totalTokens: 0,
    weeklyActivity: [],
    topProjects: [],
  }))

  const maxCount = Math.max(...stats.topProjects.map(p => p.sessionCount), 1)

  return `
    <div class="topbar">
      <h1 class="page-title">Stats</h1>
      <div class="filter-pills">
        ${(['week', 'month', 'all'] as Period[]).map(p => `
          <button class="pill ${currentPeriod === p ? 'on' : ''}" data-period="${p}">
            ${p === 'week' ? '今週' : p === 'month' ? '今月' : '全期間'}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="stats-grid">
      ${statCard('プロジェクト', stats.totalProjects.toString())}
      ${statCard('セッション', stats.totalSessions.toString())}
      ${statCard('トークン合計', fmtTokens(stats.totalTokens))}
    </div>

    <div class="section-title">アクティビティ — 直近52週</div>
    <div class="heatmap">
      ${buildHeatmap(stats.weeklyActivity)}
    </div>

    <div class="section-title">プロジェクト別セッション数</div>
    <div class="bar-list">
      ${stats.topProjects.length
        ? stats.topProjects.map(p => `
          <div class="bar-row">
            <span class="bar-name">${esc(p.name)}</span>
            <div class="bar-track">
              <div class="bar-fill" style="width:${Math.round((p.sessionCount / maxCount) * 100)}%"></div>
            </div>
            <span class="bar-val">${p.sessionCount}</span>
          </div>
        `).join('')
        : '<p class="empty-msg">データがありません</p>'}
    </div>
  `
}

function statCard(label: string, value: string): string {
  return `
    <div class="stat-card">
      <span class="stat-label">${label}</span>
      <span class="stat-val">${esc(value)}</span>
    </div>
  `
}

function buildHeatmap(activity: Stats['weeklyActivity']): string {
  const dayMap = new Map(activity.map(a => [a.date, a.count]))
  const max = Math.max(...activity.map(a => a.count), 1)

  return Array.from({ length: 364 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (363 - i))
    const date = d.toISOString().slice(0, 10)
    const count = dayMap.get(date) ?? 0
    const intensity = count === 0 ? 0 : Math.ceil((count / max) * 3)
    return `<div class="hm hm-${intensity}" title="${date}: ${count} sessions"></div>`
  }).join('')
}

export function bindStatsEvents(): void {
  bindSidebarEvents()

  document.querySelectorAll<HTMLButtonElement>('[data-period]').forEach(btn => {
    btn.addEventListener('click', async () => {
      currentPeriod = btn.dataset.period as Period
      const main = document.getElementById('main-content')
      if (main) {
        main.innerHTML = await buildMain()
        bindStatsEvents()
      }
    })
  })
}
