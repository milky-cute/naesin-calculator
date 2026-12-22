import { average, SETS, type SetId } from './average'
import type { Course, Overrides, ScenarioId } from './types'

/** 바꾼 등급을 적용한 새 목록. "등급 없음" 과목과 없는 id는 무시한다 */
export function applyScenario(courses: Course[], overrides: Overrides): Course[] {
  return courses.map(c =>
    c.grade !== 'none' && Object.hasOwn(overrides, c.id) ? { ...c, grade: overrides[c.id] } : c,
  )
}

export interface Comparison {
  current: number | null
  a: number | null
  b: number | null
  aDiff: number | null
  bDiff: number | null
  /** B−A */
  abDiff: number | null
}

const diff = (to: number | null, from: number | null) => (to === null || from === null ? null : to - from)

export function compareScenarios(courses: Course[], scenarios: Record<ScenarioId, Overrides>): Record<SetId, Comparison> {
  const withA = applyScenario(courses, scenarios.A)
  const withB = applyScenario(courses, scenarios.B)
  const compare = (set: SetId): Comparison => {
    const current = average(courses, set)
    const a = average(withA, set)
    const b = average(withB, set)
    return { current, a, b, aDiff: diff(a, current), bDiff: diff(b, current), abDiff: diff(b, a) }
  }
  return Object.fromEntries((Object.keys(SETS) as SetId[]).map(set => [set, compare(set)])) as Record<SetId, Comparison>
}
