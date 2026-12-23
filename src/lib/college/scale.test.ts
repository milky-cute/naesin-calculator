import { expect, test } from 'vitest'
import { gradeScale } from './scale'

test.each([
  [[], 3],
  [[1.5, 2.64], 3],
  [[3], 3],
  [[3.05, 1.2], 4],
  [[9], 9],
])('%j → 끝 %d등급', (values, max) => {
  const scale = gradeScale(values)
  expect(scale.max).toBe(max)
  expect(scale.percent(1)).toBe(0)
  expect(scale.percent(max)).toBe(100)
})

test('가운데 값의 위치', () => {
  expect(gradeScale([2]).percent(2)).toBe(50)
})
