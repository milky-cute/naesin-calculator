import { expect, test } from 'vitest'
import { createDefaultData } from './defaults'
import { SEMESTERS, type SemesterId } from './types'

const { courses } = createDefaultData()

test('학기별 기본 과목 수', () => {
  const count = (s: SemesterId) => courses.filter(c => c.semester === s).length
  expect(SEMESTERS.map(count)).toEqual([8, 8, 7, 7, 0, 0])
  expect(new Set(courses.map(c => c.id)).size).toBe(30)
})

test('과학탐구실험만 등급 없음이고 나머지는 미입력이다', () => {
  expect(courses.filter(c => c.grade === 'none').map(c => c.name)).toEqual(['과학탐구실험1', '과학탐구실험2'])
  expect(courses.every(c => c.grade === null || c.grade === 'none')).toBe(true)
})

test('2-2 국어 과목만 이름이 비어 있다', () => {
  expect(courses.filter(c => c.name === '')).toMatchObject([{ semester: '2-2', group: '국어', credits: 4 }])
})

test('한국사는 사회 교과군이다', () => {
  const history = courses.filter(c => ['한국사1', '한국사2'].includes(c.name))
  expect(history.map(c => c.group)).toEqual(['사회', '사회'])
})

test('시나리오와 목표는 비어 있다', () => {
  expect(createDefaultData()).toMatchObject({
    version: 2,
    scenarios: { A: {}, B: {} },
    goal: { target: null, thirdYearCredits: null },
    college: { list: [], basis: 'auto', starred: [], exam: { 국어: null, 수학: null, 영어: null, 사회탐구: null, 과학탐구: null, 한국사: null } },
  })
})
