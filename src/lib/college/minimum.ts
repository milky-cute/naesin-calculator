import { EXAM_AREAS, type College, type ExamArea } from '../types'
import type { Minimum, MinimumArea, MinimumRule } from './data'

export type MinimumResult =
  | { kind: 'met' }
  | { kind: 'unmet'; lacking: number; reasons: string[] }
  | { kind: 'needInput'; areas: ExamArea[] }
  | { kind: 'none' }
  | { kind: 'unknown' }

/** 규칙에 쓰이는 수능 영역. '탐구'는 두 과목을 모두 봐야 더 좋은 쪽을 안다 */
function usedAreas({ pool, limits }: MinimumRule): ExamArea[] {
  const used = new Set<string>([...pool, ...Object.keys(limits)])
  if (used.has('탐구')) used.add('사회탐구').add('과학탐구')
  return EXAM_AREAS.filter(area => used.has(area))
}

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0)

export function evaluateMinimum({ status, rule }: Minimum, exam: College['exam']): MinimumResult {
  if (status === 'none') return { kind: 'none' }
  if (status === 'unknown' || rule === null) return { kind: 'unknown' }

  const areas = usedAreas(rule).filter(area => exam[area] === null)
  if (areas.length > 0) return { kind: 'needInput', areas }

  // 위에서 빈칸을 걸렀으므로 쓰는 영역에는 모두 값이 있다
  const grade = (area: MinimumArea): number =>
    area === '탐구' ? Math.min(exam.사회탐구!, exam.과학탐구!) : exam[area]!

  // 필수 영역을 먼저 넣고, 남은 자리는 등급이 좋은 순으로 채우면 가장 유리한 조합이다
  const others = rule.pool.filter(area => !rule.required.includes(area)).map(grade)
  const picked = [...rule.required.map(grade), ...others.sort((a, b) => a - b)].slice(0, rule.count)

  const reasons: string[] = []
  let lacking = 0
  const add = (short: number, reason: (n: number) => string) => {
    if (short <= 0) return
    lacking += short
    reasons.push(reason(short))
  }
  const { sumMax, eachMax } = rule
  if (sumMax !== undefined) add(sum(picked) - sumMax, n => `등급 합 ${n} 초과`)
  if (eachMax !== undefined) add(sum(picked.map(g => Math.max(0, g - eachMax))), n => `기준보다 ${n}등급 부족`)
  for (const area of EXAM_AREAS) {
    const limit = rule.limits[area]
    if (limit !== undefined) add(grade(area) - limit, n => `${area} ${n}등급 부족`)
  }
  return lacking === 0 ? { kind: 'met' } : { kind: 'unmet', lacking, reasons }
}
