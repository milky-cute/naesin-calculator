import { describe, expect, test } from 'vitest'
import { createDefaultData, createEmptyCollege } from './lib/defaults'
import { makeCourse } from './lib/testCourse'
import type { AppData } from './lib/types'
import { reducer } from './state'

const state: AppData = {
  version: 2,
  courses: [makeCourse({ id: 'a', grade: 2 }), makeCourse({ id: 'b', grade: 3 })],
  scenarios: { A: { a: 1, b: 2 }, B: { a: 3 } },
  goal: { target: 1.5, thirdYearCredits: null },
  college: createEmptyCollege(),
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

describe('대학 목록', () => {
  const ids = (s: AppData) => s.college.list.map(e => e.universityId)
  const three = ['ajou', 'inha', 'sejong'].reduce((s, universityId) => reducer(s, { type: 'addUniversity', universityId }), state)

  test('맨 뒤에 추가하고 이미 있으면 그대로 둔다', () => {
    expect(ids(three)).toEqual(['ajou', 'inha', 'sejong'])
    expect(three.courses).toBe(state.courses)
    expect(reducer(three, { type: 'addUniversity', universityId: 'inha' })).toBe(three)
  })

  test('순서를 바꾸고, 끝에서 더 옮기면 그대로 둔다', () => {
    expect(ids(reducer(three, { type: 'moveUniversity', universityId: 'inha', delta: -1 }))).toEqual(['inha', 'ajou', 'sejong'])
    expect(ids(reducer(three, { type: 'moveUniversity', universityId: 'inha', delta: 1 }))).toEqual(['ajou', 'sejong', 'inha'])
    expect(reducer(three, { type: 'moveUniversity', universityId: 'ajou', delta: -1 })).toBe(three)
    expect(reducer(three, { type: 'moveUniversity', universityId: 'sejong', delta: 1 })).toBe(three)
    expect(reducer(three, { type: 'moveUniversity', universityId: 'gone', delta: 1 })).toBe(three)
  })

  test('직접 입력한 전형을 더하고 고치고 지운다', () => {
    const added = reducer(three, { type: 'addCustomTrack', universityId: 'inha' })
    const track = added.college.list[1].custom[0]
    expect(track).toEqual({ id: expect.any(String), unit: '', name: '', type: '교과', cut50: null, cut70: null, resultYear: null, minimumMemo: '' })
    const updated = reducer(added, { type: 'updateCustomTrack', universityId: 'inha', id: track.id, patch: { cut70: 2.3 } })
    expect(updated.college.list[1].custom).toEqual([{ ...track, cut70: 2.3 }])
    expect(updated.college.list[0]).toBe(added.college.list[0])
    const removed = reducer(updated, { type: 'removeCustomTrack', universityId: 'inha', id: track.id })
    expect(removed.college.list[1].custom).toEqual([])
    // 대학을 빼면 직접 입력도 함께 빠진다
    expect(reducer(updated, { type: 'removeUniversity', universityId: 'inha' }).college.list).toEqual([three.college.list[0], three.college.list[2]])
  })

  test('환산 방법과 수능 등급', () => {
    expect(reducer(state, { type: 'setBasis', basis: 'rank' }).college.basis).toBe('rank')
    expect(reducer(state, { type: 'setBasis', basis: 'auto' }).college.basis).toBe('auto')
    const exam = reducer(state, { type: 'setExam', area: '수학', grade: 2 }).college.exam
    expect(exam).toEqual({ ...state.college.exam, 수학: 2 })
  })
})

test('받은 성적과 대학 정보는 서로를 건드리지 않는다', () => {
  const mine = reducer(state, { type: 'addUniversity', universityId: 'ajou' })
  const other = createDefaultData()
  const { courses, scenarios, goal } = other
  const graded = reducer(mine, { type: 'replaceGrades', grades: { courses, scenarios, goal } })
  expect(graded).toEqual({ ...other, college: mine.college })
  expect(graded.college).toBe(mine.college)
  const cleared = reducer(mine, { type: 'setCollege', college: createEmptyCollege() })
  expect(cleared).toEqual({ ...mine, college: createEmptyCollege() })
  expect(cleared.courses).toBe(mine.courses)
})

describe('관심 전형', () => {
  const add = (s: AppData, universityId: string) => reducer(s, { type: 'addUniversity', universityId })
  const star = (s: AppData, id: string) => reducer(s, { type: 'toggleStar', id })

  test('누를 때마다 켜고 끈다', () => {
    const on = star(star(add(createDefaultData(), 'sogang'), 'sogang-1'), 'sogang-2')
    expect(on.college.starred).toEqual(['sogang-1', 'sogang-2'])
    expect(star(on, 'sogang-1').college.starred).toEqual(['sogang-2'])
  })

  test('대학을 빼면 그 대학의 별만 사라지고 다시 넣어도 돌아오지 않는다', () => {
    let s = add(add(createDefaultData(), 'korea'), 'korea-sejong')
    s = reducer(s, { type: 'addCustomTrack', universityId: 'korea-sejong', id: 'mine' })
    s = star(star(s, 'korea-1'), 'mine')
    const removed = reducer(s, { type: 'removeUniversity', universityId: 'korea-sejong' })
    expect(removed.college.starred).toEqual(['korea-1'])
    expect(add(removed, 'korea-sejong').college.starred).toEqual(['korea-1'])
    expect(reducer(s, { type: 'removeUniversity', universityId: 'korea' }).college.starred).toEqual(['mine'])
  })

  test('직접 입력한 전형을 지우면 별도 사라진다', () => {
    let s = reducer(add(createDefaultData(), 'ajou'), { type: 'addCustomTrack', universityId: 'ajou', id: 'mine' })
    expect(s.college.list[0].custom[0].id).toBe('mine')
    s = reducer(star(s, 'mine'), { type: 'removeCustomTrack', universityId: 'ajou', id: 'mine' })
    expect(s.college.starred).toEqual([])
  })
})

test('과목을 추가하면서 id를 정할 수 있다', () => {
  const next = reducer(createDefaultData(), { type: 'addCourse', semester: '3-1', id: 'new' })
  expect(next.courses.at(-1)).toMatchObject({ id: 'new', semester: '3-1', name: '' })
})

describe('과목 순서', () => {
  const course = (id: string, semester: '1-1' | '1-2') => makeCourse({ id, semester })
  // 학기가 섞여 저장돼 있어도 같은 학기 안에서만 움직인다
  const mixed: AppData = { ...state, courses: [course('a', '1-1'), course('x', '1-2'), course('b', '1-1'), course('c', '1-1')] }
  const move = (id: string, delta: -1 | 1) => reducer(mixed, { type: 'moveCourse', id, delta })
  const ids = (s: AppData, semester: string) => s.courses.filter(c => c.semester === semester).map(c => c.id)

  test('같은 학기의 앞뒤 과목과 자리를 바꾼다', () => {
    expect(ids(move('b', -1), '1-1')).toEqual(['b', 'a', 'c'])
    expect(ids(move('a', 1), '1-1')).toEqual(['b', 'a', 'c'])
    expect(ids(move('b', 1), '1-1')).toEqual(['a', 'c', 'b'])
    expect(ids(move('b', -1), '1-2')).toEqual(['x'])
  })

  test('끝에서는 더 움직이지 않는다', () => {
    expect(move('a', -1)).toBe(mixed)
    expect(move('c', 1)).toBe(mixed)
    expect(move('x', 1)).toBe(mixed)
    expect(move('gone', 1)).toBe(mixed)
  })

  test('성적과 예측은 그대로다', () => {
    const next = move('b', -1)
    expect(next.courses.toSorted((p, q) => p.id.localeCompare(q.id))).toEqual(mixed.courses.toSorted((p, q) => p.id.localeCompare(q.id)))
    expect({ ...next, courses: [] }).toEqual({ ...mixed, courses: [] })
  })
})
