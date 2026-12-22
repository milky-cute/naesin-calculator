import { parseData, saveData } from './storage'
import type { AppData } from './types'

/**
 * 이 탭에서 바뀐 데이터만 저장한다.
 * synced는 저장소와 이미 같은 데이터다. 다른 탭에서 받은 값을 다시 저장하면 두 탭이 서로를 끝없이 깨울 수 있다.
 */
export function createAutosave(s: Storage, synced: AppData | null) {
  return {
    save(data: AppData): 'skipped' | 'saved' | 'failed' {
      if (data === synced) return 'skipped'
      if (!saveData(s, data)) return 'failed'
      synced = data
      return 'saved'
    },
    /** 다른 탭이 저장한 글자를 검증한다. 돌려준 객체는 save에 넘겨도 저장하지 않는다 */
    receive(text: string): AppData | null {
      const parsed = parseData(text)
      if (!parsed.ok) return null
      synced = parsed.data
      return parsed.data
    },
  }
}
