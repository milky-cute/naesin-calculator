import { isGraded } from './average'
import { CUTS9, gradeFromRank } from './rankGrade'
import type { Course } from './types'

/** 5등급 12과목의 합이 12~36일 때의 9등급 평균 */
const TABLE = [
  1.39, 1.53, 1.73, 1.87, 2.03, 2.18, 2.31, 2.45, 2.61, 2.73, 2.88, 3.0, 3.16, 3.28, 3.41, 3.54, 3.68, 3.8, 3.95, 4.08,
  4.21, 4.34, 4.48, 4.61, 4.75,
]

/** 평균 기준 환산값의 최솟값. 전 과목 1등급일 때다 */
export const NINE_TABLE_MIN = TABLE[0]

/** 석차와 수강자 수로 구한 9등급의 학점 가중평균. 등급이 없는 과목은 세지 않는다 */
export function nineByRank(courses: Course[]): { average: number | null; used: number; excluded: number } {
  let credits = 0
  let points = 0
  let used = 0
  let excluded = 0
  for (const { rank, tieCount, headcount, ...c } of courses.filter(isGraded)) {
    const nine = rank === null || headcount === null ? null : gradeFromRank({ rank, tieCount, headcount }, CUTS9)
    if (nine === null) {
      excluded += 1
      continue
    }
    used += 1
    credits += c.credits
    points += c.credits * nine
  }
  return { average: used === 0 ? null : points / credits, used, excluded }
}

/** 5등급 평균을 환산표에 넣어 선형보간한다 */
export function nineByAverage(avg: number | null): { kind: 'none' } | { kind: 'outOfRange' } | { kind: 'ok'; value: number } {
  if (avg === null) return { kind: 'none' }
  if (avg < 1 || avg > 3) return { kind: 'outOfRange' }
  const position = avg * 12 - 12
  const i = Math.floor(position)
  const low = TABLE[i]
  const high = TABLE[i + 1] ?? low
  return { kind: 'ok', value: low + (high - low) * (position - i) }
}
