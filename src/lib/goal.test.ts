import { describe, expect, test } from 'vitest'
import { earlyRemaining, requiredAverage, solveGoal, thirdYearRemaining } from './goal'
import { makeCourse } from './testCourse'
import type { GradeValue } from './types'

const y3 = (credits: number, grade: GradeValue) => makeCourse({ semester: '3-1', credits, grade })

describe('3학년 남은 학점', () => {
  test('예상 학점에서 등급을 입력한 학점을 뺀다', () => {
    expect(thirdYearRemaining([y3(28, 2)], 56)).toEqual({ credits: 28, missing: false })
    expect(thirdYearRemaining([y3(28, null)], 56)).toEqual({ credits: 56, missing: false })
  })

  test('예상이 비어 있으면 표의 미입력 학점을 쓴다', () => {
    expect(thirdYearRemaining([y3(28, null)], null)).toEqual({ credits: 28, missing: false })
    expect(thirdYearRemaining([y3(28, 2)], null)).toEqual({ credits: 0, missing: false })
  })

  test('표의 합이 예상보다 크면 표를 따른다', () => {
    expect(thirdYearRemaining([y3(28, null)], 20).credits).toBe(28)
  })

  test('등급 없음은 학점 합에서 뺀다', () => {
    expect(thirdYearRemaining([y3(28, 2), y3(2, 'none')], 56).credits).toBe(28)
    expect(thirdYearRemaining([y3(28, 2), y3(2, 'none')], 20).credits).toBe(0)
  })

  test('3학년 학점이 전혀 없으면 빠진 계산으로 알린다', () => {
    expect(thirdYearRemaining([], null)).toEqual({ credits: 0, missing: true })
    expect(thirdYearRemaining([y3(2, 'none')], null)).toEqual({ credits: 0, missing: true })
  })
})

describe('필요 평균', () => {
  const base = { credits: 50, points: 80, remaining: 25 }

  test('남은 학점에서 필요한 평균을 구한다', () => {
    expect(requiredAverage({ ...base, target: 1.5 })).toEqual({ kind: 'ok', value: expect.closeTo(1.3, 9) })
  })

  test('정확히 1이나 5면 가능한 값이다', () => {
    expect(requiredAverage({ ...base, target: 1.4 }).kind).toBe('ok')
    expect(requiredAverage({ ...base, target: 205 / 75 }).kind).toBe('ok')
  })

  test('범위를 벗어나면 달성 불가 또는 이미 확보다', () => {
    expect(requiredAverage({ ...base, target: 1.3 }).kind).toBe('impossible')
    expect(requiredAverage({ ...base, target: 3 }).kind).toBe('secured')
  })

  test('남은 학점이 없으면 계산하지 않는다', () => {
    expect(requiredAverage({ ...base, remaining: 0, target: 1.5 })).toEqual({ kind: 'noRemaining' })
  })
})

describe('목표 역산', () => {
  test('1·2학년과 3학년 남은 학점을 합쳐 계산한다', () => {
    const courses = [makeCourse({ semester: '1-1', credits: 4, grade: 1 }), makeCourse({ semester: '2-1', credits: 4, grade: null })]
    const solved = solveGoal(courses, { target: 1.5, thirdYearCredits: 56 })
    expect(solved).toMatchObject({ early: 4, third: 56, thirdMissing: false })
    expect(solved.result).toEqual({ kind: 'ok', value: expect.closeTo((1.5 * 64 - 4) / 60, 9) })
  })

  test('미입력 4학점 과목에 등급을 넣으면 남은 학점이 4 줄어든다', () => {
    const target = makeCourse({ id: 'x', semester: '2-1', credits: 4, grade: null })
    const others = [makeCourse({ semester: '1-1', credits: 4, grade: 1 }), makeCourse({ semester: '2-2', credits: 3, grade: null })]
    const goal = { target: 1.5, thirdYearCredits: null }
    const before = solveGoal([target, ...others], goal).early
    const after = solveGoal([{ ...target, grade: 2 }, ...others], goal).early
    expect(before).toBe(7)
    expect(before - after).toBe(4)
  })

  test('1·2학년 남은 학점에 등급 없음과 3학년은 넣지 않는다', () => {
    expect(earlyRemaining([makeCourse({ credits: 4 }), makeCourse({ credits: 1, grade: 'none' }), y3(28, null)])).toBe(4)
  })

  test('목표가 비어 있으면 결과가 없다', () => {
    expect(solveGoal([], { target: null, thirdYearCredits: null })).toEqual({ early: 0, third: 0, thirdMissing: true, result: null })
  })
})
