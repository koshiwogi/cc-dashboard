import { api } from '../api.js'
import { router } from '../components/router.js'
import { renderSidebar, bindSidebarEvents } from '../components/sidebar.js'
import { fmtDate, fmtTokens, relTime, esc } from '../utils.js'
import type { Period, DayGroup } from '../types.js'

let currentPeriod: Period = 'month'
let currentQuery = ''
let debounceTimer = 0

export async function renderTimeline(): Promise<string> {
  return `
    <div class="shell">
      ${renderSidebar('timeline')}
      <main class="main" id="main-content">
        ${await buildMain()}
      </main>
    </div>
  `
}

async function buildMain(): Promise<string> {
  const groups = await api.sessions(currentPeriod, currentQuery).catch(() => [])
  return `
    <div class="topbar">
      <h1 class="page-title">Timeline</h1>
      <div class="filter-pills">
        ${(['week', 'month', 'all'] as Period[]).map(p => `
          <button class="pill ${currentPeriod === p ? 'on' : ''}" data-period="${p}">
            ${p === 'week' ? '今週' : p === 'month' ? '今月' : '全期間'}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="search-bar">
      <i class="ti ti-search"></i>
      <input
        id="search-input"
        type="text"
        placeholder="セッションを検索…"
        value="${esc(currentQuery)}"
      />
    </div>

    <div id="session-groups">
      ${groups.length ? renderGroups(groups) : renderEmpty()}
    </div>
  `
}

function renderGroups(groups: DayGroup[]): string {
  return groups.map(group => `
    <div class="day-section">
      <div class="divider-date">
        ${fmtDate(group.date)}
      </div>
      ${group.projects.map(proj => `
        <div class="proj-group">
          <div class="proj-head">
            <div class="proj-icon"><i class="ti ti-folder"></i></div>
            <span class="proj-name">${esc(proj.name)}</span>
            <span class="proj-count">${proj.sessions.length} sessions</span>
          </div>
          <div class="sess-list">
            ${proj.sessions.map(s => `
              <button
                class="sess-card"
                data-project-id="${esc(s.projectId)}"
                data-session-id="${esc(s.id)}"
              >
                <div class="sess-dot"></div>
                <div class="sess-body">
                  <div class="sess-summary">${esc(s.summary)}</div>
                  <div class="sess-meta">
                    ${relTime(s.startedAt)}
                    · ${s.messageCount} msgs
                    ${s.tokenCount ? `· ${fmtTokens(s.tokenCount)}` : ''}
                    ${s.model ? `· ${esc(s.model)}` : ''}
                  </div>
                </div>
                <i class="ti ti-arrow-right sess-arrow"></i>
              </button>
            `).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `).join('')
}

function renderEmpty(): string {
  return `
    <div class="empty-state">
      <i class="ti ti-inbox"></i>
      <p>セッションが見つかりません</p>
      <span>${currentQuery
        ? '検索キーワードを変えてみてください'
        : '~/.claude/projects/ にセッションデータがありません'
      }</span>
    </div>
  `
}

export function bindTimelineEvents(): void {
  bindSidebarEvents()

  // 期間フィルター
  document.querySelectorAll<HTMLButtonElement>('[data-period]').forEach(btn => {
    btn.addEventListener('click', async () => {
      currentPeriod = btn.dataset.period as Period
      await refreshMain()
    })
  })

  // 検索（300ms デバウンス）
  const searchInput = document.getElementById('search-input') as HTMLInputElement | null
  searchInput?.addEventListener('input', () => {
    clearTimeout(debounceTimer)
    debounceTimer = window.setTimeout(async () => {
      currentQuery = searchInput.value
      await refreshMain()
    }, 300)
  })

  // セッションクリック
  document.querySelectorAll<HTMLButtonElement>('.sess-card').forEach(card => {
    card.addEventListener('click', () => {
      const { projectId, sessionId } = card.dataset
      if (projectId && sessionId) {
        router.go({ page: 'detail', projectId, sessionId })
      }
    })
  })
}

async function refreshMain(): Promise<void> {
  const main = document.getElementById('main-content')
  if (!main) return
  main.innerHTML = await buildMain()
  bindTimelineEvents()
}
