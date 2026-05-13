import { api } from '../api.js'
import { router } from '../components/router.js'
import { renderSidebar, bindSidebarEvents } from '../components/sidebar.js'
import { fmtDatetime, fmtTokens, esc } from '../utils.js'
import type { SessionDetail } from '../types.js'

export async function renderDetail(projectId: string, sessionId: string): Promise<string> {
  const detail = await api.sessionDetail(projectId, sessionId).catch(() => null)

  if (!detail) {
    return `
      <div class="shell">
        ${renderSidebar('timeline')}
        <main class="main">
          <div class="empty-state">
            <i class="ti ti-alert-circle"></i>
            <p>セッションが見つかりません</p>
            <button class="back-btn" data-back>← Timelineに戻る</button>
          </div>
        </main>
      </div>
    `
  }

  return `
    <div class="shell">
      ${renderSidebar('timeline')}
      <main class="main">
        ${buildDetail(detail)}
      </main>
    </div>
  `
}

function buildDetail(detail: SessionDetail): string {
  return `
    <div class="detail-topbar">
      <button class="back-btn" data-back>
        <i class="ti ti-arrow-left"></i>Timelineに戻る
      </button>
      <span class="detail-project">${esc(detail.projectName)}</span>
    </div>

    <h2 class="detail-title">${esc(detail.summary)}</h2>

    <div class="detail-meta">
      <div class="dmeta-item">
        <span class="dmeta-label">日時</span>
        <span class="dmeta-val">${fmtDatetime(detail.startedAt)}</span>
      </div>
      <div class="dmeta-item">
        <span class="dmeta-label">メッセージ</span>
        <span class="dmeta-val">${detail.messageCount}</span>
      </div>
      <div class="dmeta-item">
        <span class="dmeta-label">トークン</span>
        <span class="dmeta-val">${fmtTokens(detail.tokenCount)}</span>
      </div>
      ${detail.model ? `
        <div class="dmeta-item">
          <span class="dmeta-label">モデル</span>
          <span class="dmeta-val">${esc(detail.model)}</span>
        </div>
      ` : ''}
    </div>

    <div class="msg-list">
      ${detail.messages.map(msg => buildMessage(msg)).join('')}
    </div>

    <div class="msg-nav">
      <button
        class="nav-btn"
        data-prev="${esc(detail.prevSessionId ?? '')}"
        data-project="${esc(detail.projectId)}"
        ${!detail.prevSessionId ? 'disabled' : ''}
      >
        <i class="ti ti-arrow-left"></i>前のセッション
      </button>
      <button
        class="nav-btn"
        data-next="${esc(detail.nextSessionId ?? '')}"
        data-project="${esc(detail.projectId)}"
        ${!detail.nextSessionId ? 'disabled' : ''}
      >
        次のセッション<i class="ti ti-arrow-right"></i>
      </button>
    </div>
  `
}

function buildMessage(msg: SessionDetail['messages'][number]): string {
  const isUser = msg.role === 'user'
  const isAssistant = msg.role === 'assistant'
  const roleLabel = isUser ? 'You' : isAssistant ? 'Claude' : msg.role
  const roleClass = isUser ? 'human' : isAssistant ? 'claude' : 'system'
  const icon = isUser ? 'ti-user' : isAssistant ? 'ti-sparkles' : 'ti-info-circle'

  const maxLen = 2000
  const truncated = msg.content.length > maxLen
  const display = truncated ? msg.content.slice(0, maxLen) + '…' : msg.content

  return `
    <div class="msg">
      <div class="msg-head">
        <i class="ti ${icon} msg-icon ${roleClass}"></i>
        <span class="msg-role ${roleClass}">${roleLabel}</span>
        ${msg.timestamp
          ? `<span class="msg-time">${fmtDatetime(msg.timestamp)}</span>`
          : ''}
      </div>
      <div class="msg-body">${esc(display)}</div>
    </div>
  `
}

export function bindDetailEvents(): void {
  bindSidebarEvents()

  // 戻るボタン
  document.querySelectorAll<HTMLButtonElement>('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => router.go({ page: 'timeline' }))
  })

  // 前のセッション
  document.querySelectorAll<HTMLButtonElement>('[data-prev]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sessionId = btn.dataset.prev
      const projectId = btn.dataset.project
      if (sessionId && projectId) {
        router.go({ page: 'detail', projectId, sessionId })
      }
    })
  })

  // 次のセッション
  document.querySelectorAll<HTMLButtonElement>('[data-next]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sessionId = btn.dataset.next
      const projectId = btn.dataset.project
      if (sessionId && projectId) {
        router.go({ page: 'detail', projectId, sessionId })
      }
    })
  })
}
