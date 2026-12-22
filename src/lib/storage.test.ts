import { describe, expect, test } from 'vitest'
import { createDefaultData } from './defaults'
import { clearOwnKeys, DATA_KEY, loadData, parseData, parseInteger, parseTarget, saveData } from './storage'
import { makeCourse } from './testCourse'
import { makeStorage } from './testStorage'
import type { AppData } from './types'

const data: AppData = {
  version: 1,
  courses: [
    makeCourse({ id: 'a', grade: 2, rank: 21, tieCount: 1, headcount: 200 }),
    makeCourse({ id: 'b', grade: 'none', name: '' }),
    makeCourse({ id: 'c' }),
  ],
  scenarios: { A: { a: 1 }, B: {} },
  goal: { target: 1.5, thirdYearCredits: 56 },
}

describe('읽기와 쓰기', () => {
  test('저장한 뒤 읽으면 같은 데이터다', () => {
    const s = makeStorage()
    expect(saveData(s, data)).toBe(true)
    expect(loadData(s)).toEqual({ kind: 'ok', data })
    expect(parseData(JSON.stringify(createDefaultData()))).toEqual({ ok: true, data: createDefaultData() })
  })

  test('저장된 값이 없으면 empty다', () => {
    expect(loadData(makeStorage())).toEqual({ kind: 'empty' })
  })

  test('깨진 값은 알리고 그대로 둔다', () => {
    const s = makeStorage({ [DATA_KEY]: '{' })
    expect(loadData(s)).toEqual({ kind: 'corrupt', reason: expect.any(String) })
    expect(s.getItem(DATA_KEY)).toBe('{')
  })

  test('저장소가 막히면 unavailable과 false다', () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    expect(loadData({ ...makeStorage(), getItem: blocked })).toEqual({ kind: 'unavailable' })
    expect(saveData({ ...makeStorage(), setItem: blocked }, data)).toBe(false)
  })
})

describe('검증', () => {
  const withCourse = (patch: object) => ({ ...data, courses: [{ ...data.courses[0], ...patch }] })
  test.each([
    ['JSON이 아님', '{'],
    ['객체가 아님', 'null'],
    ['모르는 버전', { version: 2 }],
    ['학점 0', withCourse({ credits: 0 })],
    ['소수 학점', withCourse({ credits: 1.5 })],
    ['등급 6', withCourse({ grade: 6 })],
    ['모르는 학기', withCourse({ semester: '4-1' })],
    ['모르는 교과군', withCourse({ group: '체육' })],
    ['석차 0', withCourse({ rank: 0 })],
    ['이름이 글자가 아님', withCourse({ name: 3 })],
    ['중복 id', { ...data, courses: [data.courses[0], data.courses[0]] }],
    ['과목 없음', { ...data, courses: undefined }],
    ['목표가 숫자가 아님', { ...data, goal: { target: 'x', thirdYearCredits: null } }],
    ['목표가 범위 밖', { ...data, goal: { target: 6, thirdYearCredits: null } }],
    ['예상 학점이 음수', { ...data, goal: { target: null, thirdYearCredits: -1 } }],
    ['시나리오 등급 0', { ...data, scenarios: { A: { a: 0 }, B: {} } }],
    ['시나리오 없음', { ...data, scenarios: undefined }],
  ])('거절: %s', (_, value) => {
    const text = typeof value === 'string' ? value : JSON.stringify(value)
    expect(parseData(text)).toEqual({ ok: false, reason: expect.stringMatching(/[가-힣]/) })
  })

  test('모르는 항목은 버린다', () => {
    const text = JSON.stringify({ ...data, extra: 1, goal: { ...data.goal, extra: 2 } })
    expect(parseData(text)).toEqual({ ok: true, data })
  })
})

test('초기화는 이 앱의 키만 지운다', () => {
  const s = makeStorage({ 'naesin-calculator:data': '1', 'other-site': '2', 'naesin-calculator:theme': 'dark' })
  clearOwnKeys(s)
  expect(s.length).toBe(1)
  expect(s.getItem('other-site')).toBe('2')
})

test('정수 입력 해석', () => {
  expect(parseInteger('4', 1)).toBe(4)
  expect(parseInteger(' 12 ', 1)).toBe(12)
  expect(['', '0', '1.5', '-1', 'abc', '1e3'].map(t => parseInteger(t, 1))).toEqual([null, null, null, null, null, null])
  expect(parseInteger('0', 0)).toBe(0)
})

test('목표 평균 입력 해석', () => {
  expect(['1', '1.', '1.5', ' 5 ', '2.75'].map(parseTarget)).toEqual([1, 1, 1.5, 5, 2.75])
  expect(['', '0.9', '5.1', '-1', 'abc', '1,5', '1.5.2'].map(parseTarget)).toEqual([null, null, null, null, null, null, null])
})
