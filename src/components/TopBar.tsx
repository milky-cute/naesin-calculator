import { routeHash, TABS, type TabId } from '../lib/route'
import type { AppData } from '../lib/types'
import { StatusLine } from './StatusLine'

const ICONS: Record<TabId, string> = {
  home: 'M3 10l8-7 8 7v9H3z',
  grades: 'M4 4h14M4 11h14M4 18h9',
  goal: 'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  college: 'M2 8l9-5 9 5-9 5zM6 11v5c3 2 7 2 10 0v-5',
}

export function TopBar({ tab, data, onSettings }: { tab: TabId; data: AppData; onSettings(): void }) {
  return (
    <header className={tab === 'home' ? 'top at-home' : 'top'}>
      <div className="bar">
        <h1>내신 계산기</h1>
        {/* 좁은 화면에서는 아래쪽에 고정된다 */}
        <nav className="tabs" aria-label="탭">
          {TABS.map(([id, label]) => (
            <a key={id} href={routeHash({ tab: id, detail: null })} aria-current={id === tab ? 'page' : undefined}>
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                <path d={ICONS[id]} />
              </svg>
              {label}
            </a>
          ))}
        </nav>
        <button type="button" className="text" onClick={onSettings}>
          설정
        </button>
      </div>
      {tab !== 'home' && <StatusLine data={data} />}
    </header>
  )
}
