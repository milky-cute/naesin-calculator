export type TabId = 'home' | 'grades' | 'goal' | 'college'

export const TABS: readonly (readonly [TabId, string])[] = [
  ['home', '홈'],
  ['grades', '성적'],
  ['goal', '목표'],
  ['college', '대학'],
]

export interface Route {
  tab: TabId
  /** 대학 탭에서 상세 창에 연 전형 id */
  detail: string | null
}

/** 한 페이지였을 때의 구역 이름 */
const OLD_SECTIONS: Record<string, TabId> = { input: 'grades', plan: 'goal' }

function decode(text: string): string | null {
  try {
    return decodeURIComponent(text) || null
  } catch {
    return null
  }
}

export function parseRoute(hash: string): Route {
  const [name, ...rest] = hash.replace(/^#/, '').split('/')
  const tab = TABS.find(([id]) => id === name)?.[0] ?? (Object.hasOwn(OLD_SECTIONS, name) ? OLD_SECTIONS[name] : 'home')
  return { tab, detail: tab === 'college' ? decode(rest.join('/')) : null }
}

export function routeHash({ tab, detail }: Route): string {
  return detail === null ? `#${tab}` : `#${tab}/${encodeURIComponent(detail)}`
}
