import { expect, test } from 'vitest'
import { createDefaultData } from './lib/defaults'
import { makeCourse } from './lib/testCourse'
import type { AppData } from './lib/types'
import { reducer } from './state'

const state: AppData = {
  version: 1,
  courses: [makeCourse({ id: 'a', grade: 2 }), makeCourse({ id: 'b', grade: 3 })],
  scenarios: { A: { a: 1, b: 2 }, B: { a: 3 } },
  goal: { target: 1.5, thirdYearCredits: null },
}

test('과목을 추가한다', () => {
  const next = reducer(state, { type: 'addCourse', semester: '3-1' })
  expect(next.courses).toHaveLength(3)
  expect(next.courses[2]).toMatchObject({ semester: '3-1', name: '', group: '기타', credits: 4, grade: null })
  const ids = reducer(next, { type: 'addCourse', semester: '3-1' }).courses.map(c => c.id)
  expect(new Set(ids).size).toBe(4)
})

test('과목 하나만 고친다', () => {
  const next = reducer(state, { type: 'updateCourse', id: 'a', patch: { grade: null } })
  expect(next.courses[0]).toEqual({ ...state.courses[0], grade: null })
  expect(next.courses[1]).toBe(state.courses[1])
})

test('과목을 지우면 시나리오에서도 뺀다', () => {
  const next = reducer(state, { type: 'removeCourse', id: 'a' })
  expect(next.courses.map(c => c.id)).toEqual(['b'])
  expect(next.scenarios).toEqual({ A: { b: 2 }, B: {} })
})

test('시나리오만 바꾸고 원본 과목은 그대로 둔다', () => {
  const set = reducer(state, { type: 'setOverride', scenario: 'B', id: 'b', grade: 1 })
  expect(set.scenarios).toEqual({ A: { a: 1, b: 2 }, B: { a: 3, b: 1 } })
  expect(set.courses).toBe(state.courses)
  const cleared = reducer(state, { type: 'setOverride', scenario: 'A', id: 'a', grade: null })
  expect(cleared.scenarios.A).toEqual({ b: 2 })
  expect(cleared.courses).toBe(state.courses)
})

test('목표를 일부만 고친다', () => {
  expect(reducer(state, { type: 'setGoal', patch: { thirdYearCredits: 56 } }).goal).toEqual({ target: 1.5, thirdYearCredits: 56 })
})

test('전체를 교체한다', () => {
  const data = createDefaultData()
  expect(reducer(state, { type: 'replace', data })).toBe(data)
})
