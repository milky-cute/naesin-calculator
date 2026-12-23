import { describe, expect, test } from 'vitest'
import { average } from '../average'
import { nineByAverage, nineByRank } from '../nineGrade'
import { makeCourse } from '../testCourse'
import { overallNine, resolveBasis } from './basis'

const plain = makeCourse({ credits: 4, grade: 2 })
const ranked = makeCourse({ credits: 4, grade: 1, rank: 8, headcount: 200 })

describe('자동 기준', () => {
  test('석차로 환산할 수 있는 과목이 하나라도 있으면 석차, 없으면 평균', () => {
    expect(resolveBasis([plain, ranked], 'auto')).toBe('rank')
    expect(resolveBasis([plain], 'auto')).toBe('average')
    expect(resolveBasis([], 'auto')).toBe('average')
  })

  test('석차가 미완성이거나 잘못됐거나, 등급이 없는 과목의 석차는 세지 않는다', () => {
    expect(resolveBasis([{ ...ranked, headcount: null }], 'auto')).toBe('average')
    expect(resolveBasis([{ ...ranked, rank: 201 }], 'auto')).toBe('average')
    expect(resolveBasis([{ ...ranked, grade: null }], 'auto')).toBe('average')
    expect(resolveBasis([{ ...ranked, grade: 'none' }], 'auto')).toBe('average')
  })

  test('직접 고른 기준이 먼저다', () => {
    expect(resolveBasis([plain, ranked], 'average')).toBe('average')
    expect(resolveBasis([plain], 'rank')).toBe('rank')
  })
})

describe('전 과목 환산값', () => {
  const courses = [plain, ranked, makeCourse({ grade: null }), makeCourse({ grade: 'none' })]

  test('기존 계산과 같은 값에 쓴 과목 수를 붙인다', () => {
    expect(overallNine(courses, 'rank')).toEqual({ value: nineByRank(courses).average, outOfRange: false, used: 1, total: 2 })
    expect(overallNine(courses, 'average')).toEqual({
      value: (nineByAverage(average(courses)) as { value: number }).value,
      outOfRange: false,
      used: 2,
      total: 2,
    })
  })

  test('값이 없거나 범위 밖인 경우', () => {
    expect(overallNine([], 'average')).toEqual({ value: null, outOfRange: false, used: 0, total: 0 })
    expect(overallNine([plain], 'rank')).toEqual({ value: null, outOfRange: false, used: 0, total: 1 })
    expect(overallNine([{ ...plain, grade: 4 }], 'average')).toEqual({ value: null, outOfRange: true, used: 1, total: 1 })
  })
})
