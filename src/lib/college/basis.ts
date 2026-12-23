import { average, isGraded } from '../average'
import { nineByAverage, nineByRank } from '../nineGrade'
import type { Basis, College, Course } from '../types'

/** 자동이면 석차로 환산할 수 있는 과목이 하나라도 있을 때 석차, 없으면 평균. 모든 전형에 같은 기준을 쓴다 */
export function resolveBasis(courses: Course[], setting: College['basis']): Basis {
  if (setting !== 'auto') return setting
  return nineByRank(courses).used > 0 ? 'rank' : 'average'
}

export interface OverallNine {
  value: number | null
  /** 평균 기준 환산표의 범위를 벗어남 */
  outOfRange: boolean
  /** 계산에 쓴 과목 수와 등급이 있는 과목 수 */
  used: number
  total: number
}

/** 환산값 옆에 붙이는 기준. 석차 기준이면 계산에 쓴 과목 수를 함께 알린다 */
export const basisText = (basis: Basis, { used, total }: OverallNine): string =>
  basis === 'rank' ? `석차 ${used}/${total}과목` : '평균 기준'

export function overallNine(courses: Course[], basis: Basis): OverallNine {
  const total = courses.filter(isGraded).length
  if (basis === 'rank') {
    const { average: value, used } = nineByRank(courses)
    return { value, outOfRange: false, used, total }
  }
  const nine = nineByAverage(average(courses))
  return { value: nine.kind === 'ok' ? nine.value : null, outOfRange: nine.kind === 'outOfRange', used: total, total }
}
