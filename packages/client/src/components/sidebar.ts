import { router } from './router.js'

export function renderSidebar(activePage: 'timeline' | 'stats'): string {
  return `
    <nav class="sidebar">
      <div class="sb-logo">
        <div class="sb-mark">cc</div>
        <span class="sb-name">cc-dashboard</span>
      </div>
      <div class="sb-nav">
        <button class="sb-item ${activePage === 'timeline' ? 'on' : ''}" data-nav="timeline">
          <i class="ti ti-timeline"></i>Timeline
        </button>
        <button class="sb-item ${activePage === 'stats' ? 'on' : ''}" data-nav="stats">
          <i class="ti ti-chart-bar"></i>Stats
        </button>
      </div>
      <div class="sb-foot">~/.claude/projects</div>
    </nav>
  `
}

export function bindSidebarEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.nav as 'timeline' | 'stats'
      router.go({ page })
    })
  })
}
