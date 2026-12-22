import type { Course } from './types'

let nextId = 0

/** 테스트용 가상 과목 */
export function makeCourse(partial: Partial<Course>): Course {
  nextId += 1
  return {
    id: `test-${nextId}`,
    semester: '1-1',
    name: '가상 과목',
    group: '국어',
    credits: 4,
    grade: null,
    rank: null,
    tieCount: null,
    headcount: null,
    ...partial,
  }
}
