import { expect, test } from 'vitest'
import { applyScenario, compareScenarios } from './scenario'
import { makeCourse } from './testCourse'

const sample = [
  makeCourse({ id: 'k', group: '국어', credits: 4, grade: 1 }),
  makeCourse({ id: 'm', group: '수학', credits: 4, grade: 2 }),
  makeCourse({ id: 's', group: '과학', credits: 3, grade: 1 }),
]

test('현재, A, B 평균과 차이를 비교하고 원본은 바꾸지 않는다', () => {
  const before = structuredClone(sample)
  const r = compareScenarios(sample, { A: { m: 1 }, B: { m: 3 } })
  expect(r.all).toMatchObject({ current: 15 / 11, a: 1, b: 19 / 11 })
  expect(r.all.aDiff).toBeCloseTo(-4 / 11, 9)
  expect(r.all.bDiff).toBeCloseTo(4 / 11, 9)
  expect(r.all.abDiff).toBeCloseTo(8 / 11, 9)
  expect(r.ms).toMatchObject({ current: 11 / 7, a: 1, b: 15 / 7 })
  expect(sample).toEqual(before)
})

test('한쪽 평균이 없으면 차이도 없다', () => {
  const r = compareScenarios([makeCourse({ id: 'u' })], { A: { u: 2 }, B: {} })
  expect(r.all).toEqual({ current: null, a: 2, b: null, aDiff: null, bDiff: null, abDiff: null })
})

test('미입력 과목에도 예상 등급을 넣는다', () => {
  expect(applyScenario([makeCourse({ id: 'u', grade: null })], { u: 2 })[0].grade).toBe(2)
})

test('없는 과목과 등급 없음 과목은 무시한다', () => {
  expect(applyScenario([makeCourse({ id: 'n', grade: 'none' })], { n: 1, gone: 1 })).toMatchObject([{ id: 'n', grade: 'none' }])
})
