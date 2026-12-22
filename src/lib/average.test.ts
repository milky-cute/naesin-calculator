import { expect, test } from 'vitest'
import { average, totals } from './average'
import { formatAverage, formatDiff } from './format'
import { makeCourse } from './testCourse'

const sample = [
  makeCourse({ group: '국어', credits: 4, grade: 1 }),
  makeCourse({ group: '수학', credits: 4, grade: 2 }),
  makeCourse({ group: '과학', credits: 3, grade: 1 }),
]

test('학점 가중평균을 반올림 없이 구한다', () => {
  expect(average(sample)).toBe(15 / 11)
  expect(totals(sample)).toEqual({ credits: 11, points: 15 })
})

test('조합마다 해당 교과군만 쓴다', () => {
  expect(average(sample, 'kem')).toBe(12 / 8)
  expect(average(sample, 'ms')).toBe(11 / 7)
  const withEnglish = [...sample, makeCourse({ group: '영어', credits: 2, grade: 3 }), makeCourse({ group: '사회', credits: 4, grade: 5 })]
  expect(average(withEnglish, 'kem')).toBe(18 / 10)
  expect(average(withEnglish, 'kems')).toBe(21 / 13)
})

test('미입력과 등급 없음은 평균에서 뺀다', () => {
  expect(average([...sample, makeCourse({ grade: null }), makeCourse({ grade: 'none' })])).toBe(15 / 11)
})

test('대상 과목이 없으면 null이다', () => {
  expect(average([])).toBeNull()
})

test('평균은 소수 둘째 자리로, 없으면 –로 표시한다', () => {
  expect(formatAverage(15 / 11)).toBe('1.36')
  expect(formatAverage(null)).toBe('–')
})

test('차이는 부호와 함께 표시한다', () => {
  expect(formatDiff(0.363)).toBe('+0.36')
  expect(formatDiff(-0.363)).toBe('−0.36')
  expect(formatDiff(-0.001)).toBe('0.00')
  expect(formatDiff(null)).toBe('–')
})
