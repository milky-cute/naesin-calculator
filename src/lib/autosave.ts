import { createEmptyCollege } from './defaults'
import { parseCollege, parseGrades, saveBoth, saveCollege, saveGrades } from './storage'
import type { AppData, College, Grades } from './types'

/**
 * 이 탭에서 바뀐 칸만 저장한다. synced는 저장소와 이미 같은 데이터다. null이면 두 칸을 함께 써야 한다.
 *
 * 저장했거나 받은 객체를 모두 기억한다. 마지막 하나만 기억하면, 변경 두 개가 잇달아 왔을 때 늦게 그려진
 * 먼저 온 값을 이 탭의 변경으로 착각해 다른 탭의 새 성적을 옛 값으로 덮어쓴다.
 *
 * holdCollege는 대학 칸을 읽지 못했을 때 쓴다. saveAll이 성공할 때까지 그 칸을 덮어쓰지 않는다.
 */
export function createAutosave(s: Storage, synced: AppData | null, { holdCollege = false } = {}) {
  const known = new WeakSet<object>()
  const knowGrades = ({ courses, scenarios, goal }: Grades) => void known.add(courses).add(scenarios).add(goal)
  const knowsGrades = ({ courses, scenarios, goal }: Grades) => [courses, scenarios, goal].every(part => known.has(part))
  if (synced) {
    knowGrades(synced)
    known.add(synced.college)
  }

  const saveAll = (data: AppData): boolean => {
    if (!saveBoth(s, data)) return false
    knowGrades(data)
    known.add(data.college)
    holdCollege = false
    return true
  }

  return {
    save(data: AppData): 'skipped' | 'saved' | 'failed' {
      const gradesChanged = !knowsGrades(data)
      const collegeChanged = !holdCollege && !known.has(data.college)
      if (gradesChanged && collegeChanged) return saveAll(data) ? 'saved' : 'failed'
      if (gradesChanged) {
        if (!saveGrades(s, data)) return 'failed'
        knowGrades(data)
        return 'saved'
      }
      if (collegeChanged) {
        if (!saveCollege(s, data.college)) return 'failed'
        known.add(data.college)
        return 'saved'
      }
      return 'skipped'
    },

    /** 두 칸을 모두 쓴다. false면 두 칸이 모두 그대로다. 불러오기와 초기화가 쓴다 */
    saveAll,

    /** 다른 탭이 저장한 성적. 돌려준 값은 save에 넘겨도 저장하지 않는다 */
    receiveGrades(text: string): Grades | null {
      const grades = parseGrades(text)
      if (grades) knowGrades(grades)
      return grades
    },

    /** 다른 탭이 저장한 대학 정보. null은 다른 탭이 초기화해 칸을 지웠다는 뜻이다 */
    receiveCollege(text: string | null): College | null {
      const parsed = text === null ? { ok: true as const, college: createEmptyCollege() } : parseCollege(text)
      if (!parsed.ok) return null
      known.add(parsed.college)
      holdCollege = false
      return parsed.college
    },
  }
}
