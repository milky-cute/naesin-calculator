import { totals } from './average'
import type { Course, Goal } from './types'

const EPSILON = 1e-9

const isThirdYear = (c: Course) => c.semester.startsWith('3')

const ungradedCredits = (courses: Course[]) => courses.reduce((sum, c) => (c.grade === null ? sum + c.credits : sum), 0)

/** 1·2학년 미입력 과목의 학점 합 */
export function earlyRemaining(courses: Course[]): number {
  return ungradedCredits(courses.filter(c => !isThirdYear(c)))
}

/** expected는 3학년 전체 예상 학점(등급 없는 과목 제외). missing이면 3학년이 빠진 계산이다 */
export function thirdYearRemaining(courses: Course[], expected: number | null): { credits: number; missing: boolean } {
  const third = courses.filter(isThirdYear)
  const graded = totals(third).credits
  const listed = graded + ungradedCredits(third)
  return {
    credits: Math.max(expected ?? 0, listed) - graded,
    missing: expected === null && listed === 0,
  }
}

type Required = { kind: 'noRemaining' } | { kind: 'impossible' | 'secured' | 'ok'; value: number }

/** 목표 평균을 맞추려면 남은 학점에서 받아야 하는 평균 */
export function requiredAverage(input: { credits: number; points: number; remaining: number; target: number }): Required {
  const { credits, points, remaining, target } = input
  if (remaining <= 0) return { kind: 'noRemaining' }
  const value = (target * (credits + remaining) - points) / remaining
  if (value < 1 - EPSILON) return { kind: 'impossible', value }
  if (value > 5 + EPSILON) return { kind: 'secured', value }
  return { kind: 'ok', value }
}

export function solveGoal(
  courses: Course[],
  goal: Goal,
): { early: number; third: number; thirdMissing: boolean; result: Required | null } {
  const early = earlyRemaining(courses)
  const third = thirdYearRemaining(courses, goal.thirdYearCredits)
  return {
    early,
    third: third.credits,
    thirdMissing: third.missing,
    result:
      goal.target === null
        ? null
        : requiredAverage({ ...totals(courses), remaining: early + third.credits, target: goal.target }),
  }
}
