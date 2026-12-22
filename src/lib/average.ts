import type { Course, Grade5, SubjectGroup } from './types'

export type SetId = 'all' | 'kem' | 'kems' | 'ms'

/** groups가 null이면 전 과목 */
export const SETS: Record<SetId, { label: string; groups: SubjectGroup[] | null }> = {
  all: { label: '전 과목', groups: null },
  kem: { label: '국영수', groups: ['국어', '영어', '수학'] },
  kems: { label: '국영수과', groups: ['국어', '영어', '수학', '과학'] },
  ms: { label: '수학·과학', groups: ['수학', '과학'] },
}

export function isGraded(c: Course): c is Course & { grade: Grade5 } {
  return typeof c.grade === 'number'
}

/** 등급이 있는 과목의 학점 합과 Σ(학점×등급) */
export function totals(courses: Course[]): { credits: number; points: number } {
  let credits = 0
  let points = 0
  for (const c of courses) {
    if (!isGraded(c)) continue
    credits += c.credits
    points += c.credits * c.grade
  }
  return { credits, points }
}

export function average(courses: Course[], set: SetId = 'all'): number | null {
  const { groups } = SETS[set]
  const { credits, points } = totals(groups ? courses.filter(c => groups.includes(c.group)) : courses)
  return credits === 0 ? null : points / credits
}
