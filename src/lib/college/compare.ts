import { average, isGraded } from '../average'
import { NINE_TABLE_MIN, nineByAverage, nineByRank } from '../nineGrade'
import type { College, Course, TrackType } from '../types'
import { COMFORTABLE_MAX, SIMILAR_MAX } from './criteria'
import type { Subjects } from './data'

export type MyNineGrade =
  | { kind: 'ok'; value: number; excluded: number }
  | { kind: 'noGrades' }
  | { kind: 'noRanks' }
  | { kind: 'outOfRange' }

export type VerdictLabel = '입결보다 여유' | '입결과 비슷' | '입결보다 부족'

export type Comparison =
  | { kind: 'judged'; d: number; label: VerdictLabel }
  | { kind: 'notJudged'; why: 'holistic' | 'averageOnly' | 'noResult' | 'belowTable' | 'noMine' }

/** 반영 교과의 성적으로 구한 9등급 환산값. subjects가 null이면 전 과목 */
export function myNineGrade(
  courses: Course[],
  subjects: Subjects | null,
  basis: College['basis'],
  extraCourses: readonly string[] = [],
): MyNineGrade {
  const groups = subjects?.groups ?? null
  const used = courses.filter(
    c => isGraded(c) && (groups === null || groups.includes(c.group) || extraCourses.some(name => c.name.startsWith(name))),
  )
  if (used.length === 0) return { kind: 'noGrades' }
  if (basis === 'rank') {
    const { average: value, excluded } = nineByRank(used)
    return value === null ? { kind: 'noRanks' } : { kind: 'ok', value, excluded }
  }
  const nine = nineByAverage(average(used))
  return nine.kind === 'ok' ? { kind: 'ok', value: nine.value, excluded: 0 } : { kind: 'outOfRange' }
}

/** 화면의 숫자와 판정이 어긋나지 않게 formatDiff와 똑같이 둘째 자리로 반올림한 뒤 판정한다 */
export function verdict(mine: number, cut70: number): { d: number; label: VerdictLabel } {
  const raw = mine - cut70
  const hundredths = Math.sign(raw) * Math.round(Math.abs(raw) * 100 + 1e-6) || 0
  const within = (max: number) => hundredths <= Math.round(max * 100)
  return {
    d: hundredths / 100,
    label: within(COMFORTABLE_MAX) ? '입결보다 여유' : within(SIMILAR_MAX) ? '입결과 비슷' : '입결보다 부족',
  }
}

export function compareTrack(input: {
  type: TrackType
  cut70: number | null
  average: number | null
  basis: College['basis']
  mine: MyNineGrade
}): Comparison {
  const { type, cut70, basis, mine } = input
  if (type !== '교과') return { kind: 'notJudged', why: 'holistic' }
  if (cut70 === null) return { kind: 'notJudged', why: input.average === null ? 'noResult' : 'averageOnly' }
  // 환산표는 전 과목 1등급도 NINE_TABLE_MIN으로 바꾸므로 그보다 낮은 컷과는 비교할 수 없다
  if (basis === 'average' && cut70 < NINE_TABLE_MIN) return { kind: 'notJudged', why: 'belowTable' }
  if (mine.kind !== 'ok') return { kind: 'notJudged', why: 'noMine' }
  return { kind: 'judged', ...verdict(mine.value, cut70) }
}
