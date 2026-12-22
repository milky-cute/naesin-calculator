import { expect, test } from 'vitest'
import { makeCourse } from './testCourse'
import { trendPoints, trendVerdict } from './trend'

const p = (...v: [number, number][]) => v.map(([x, y]) => ({ x, y }))

test('기울기 ±0.05를 경계로 판정한다', () => {
  expect(trendVerdict(p([1, 2], [2, 1.95]))).toBe('상승')
  expect(trendVerdict(p([1, 1.95], [2, 2]))).toBe('하락')
  expect(trendVerdict(p([1, 2], [2, 1.96]))).toBe('유지')
})

test('빈 학기도 간격으로 센다', () => {
  expect(trendVerdict(p([1, 2], [3, 1.92]))).toBe('유지')
})

test('세 점 이상은 최소제곱 기울기를 쓴다', () => {
  // 양 끝은 같지만 가운데 값까지 쓰면 기울기는 +0.01
  expect(trendVerdict(p([1, 2], [2, 1.5], [3, 1.6], [4, 2]))).toBe('유지')
  expect(trendVerdict(p([1, 3], [2, 2], [3, 1]))).toBe('상승')
})

test('두 학기 미만이면 판정하지 않는다', () => {
  expect(trendVerdict(p([1, 2]))).toBeNull()
  expect(trendVerdict([])).toBeNull()
})

test('빈 학기는 점을 만들지 않는다', () => {
  const courses = [makeCourse({ semester: '1-1', grade: 2 }), makeCourse({ semester: '1-2' }), makeCourse({ semester: '2-1', grade: 1 })]
  expect(trendPoints(courses, 'all')).toEqual([{ x: 1, y: 2 }, { x: 3, y: 1 }])
  expect(trendPoints(courses, 'ms')).toEqual([])
})
