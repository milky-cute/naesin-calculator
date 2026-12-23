import { parseData, saveData } from './storage'
import type { AppData } from './types'

/**
 * 이 탭에서 바뀐 데이터만 저장한다. synced는 저장소와 이미 같은 데이터다.
 *
 * 저장했거나 받은 객체를 모두 기억한다. 마지막 하나만 기억하면, 변경 두 개가 잇달아 왔을 때 늦게 그려진
 * 먼저 온 값을 이 탭의 변경으로 착각해 다른 탭의 새 성적을 옛 값으로 덮어쓴다.
 */
export function createAutosave(s: Storage, synced: AppData | null) {
  const known = new WeakSet<AppData>()
  if (synced) known.add(synced)
  return {
    save(data: AppData): 'skipped' | 'saved' | 'failed' {
      if (known.has(data)) return 'skipped'
      if (!saveData(s, data)) return 'failed'
      known.add(data)
      return 'saved'
    },
    /**
     * 다른 탭이 저장한 글자를 검증한다. 돌려준 객체는 save에 넘겨도 저장하지 않는다.
     *
     * 업데이트 전부터 열려 있던 탭은 대학 정보 없이 버전 1로 저장한다. 그때만 이 탭의 대학 정보를 합치고,
     * 저장소에서 사라진 것을 되살리도록 save가 한 번 저장하게 둔다. 예전 탭은 버전 2를 읽지 못해 되풀이되지 않는다.
     */
    receive(text: string, current: AppData): AppData | null {
      const parsed = parseData(text)
      if (!parsed.ok) return null
      if (parsed.migrated) return { ...parsed.data, college: current.college }
      known.add(parsed.data)
      return parsed.data
    },
  }
}
