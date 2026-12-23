import { describe, expect, test } from 'vitest'
import { createDefaultData, createEmptyCollege } from './defaults'
import { clearOwnKeys, DATA_KEY, loadData, parseCut, parseData, parseInteger, parseTarget, saveData } from './storage'
import { makeCourse } from './testCourse'
import { makeStorage } from './testStorage'
import type { AppData, College } from './types'

const college: College = {
  list: [
    {
      universityId: 'ajou',
      custom: [{ id: 'c1', unit: '물리학과', name: '가상 전형', type: '교과', cut50: 2.1, cut70: 2.35, resultYear: 2026, minimumMemo: '메모' }],
    },
    { universityId: 'gone-univ', custom: [] },
  ],
  basis: 'rank',
  exam: { ...createEmptyCollege().exam, 수학: 2, 한국사: 4 },
}

const data: AppData = {
  version: 2,
  courses: [
    makeCourse({ id: 'a', grade: 2, rank: 21, tieCount: 1, headcount: 200 }),
    makeCourse({ id: 'b', grade: 'none', name: '' }),
    makeCourse({ id: 'c' }),
  ],
  scenarios: { A: { a: 1 }, B: {} },
  goal: { target: 1.5, thirdYearCredits: 56 },
  college,
}

/** 버전 1이 저장하던 모양 */
const { college: _, ...rest } = data
const v1 = { ...rest, version: 1 }

describe('읽기와 쓰기', () => {
  test('저장한 뒤 읽으면 같은 데이터다', () => {
    const s = makeStorage()
    expect(saveData(s, data)).toBe(true)
    expect(loadData(s)).toEqual({ kind: 'ok', data })
    expect(parseData(JSON.stringify(createDefaultData()))).toEqual({ ok: true, migrated: false, data: createDefaultData() })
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
    ['모르는 버전', { ...data, version: 3 }],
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
    expect(parseData(text)).toEqual({ ok: true, migrated: false, data })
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

describe('버전 1 이전', () => {
  test('성적, 예측, 목표를 그대로 두고 빈 대학 정보를 붙인다', () => {
    expect(parseData(JSON.stringify(v1))).toEqual({ ok: true, migrated: true, data: { ...data, college: createEmptyCollege() } })
  })

  test('읽기만으로는 저장된 글자를 바꾸지 않는다', () => {
    const s = makeStorage({ [DATA_KEY]: JSON.stringify(v1) })
    expect(loadData(s)).toEqual({ kind: 'ok', data: { ...data, college: createEmptyCollege() } })
    expect(s.getItem(DATA_KEY)).toBe(JSON.stringify(v1))
  })

  test('버전 1도 검증은 똑같이 한다', () => {
    expect(parseData(JSON.stringify({ ...v1, courses: [{ ...v1.courses[0], credits: 0 }] })).ok).toBe(false)
  })
})

describe('대학 정보 검증', () => {
  const withCollege = (patch: object) => ({ ...data, college: { ...college, ...patch } })
  const withTrack = (patch: object) => withCollege({ list: [{ universityId: 'ajou', custom: [{ ...college.list[0].custom[0], ...patch }] }] })
  test.each([
    ['대학 정보 없음', { ...data, college: undefined }],
    ['목록 없음', withCollege({ list: null })],
    ['같은 대학 두 번', withCollege({ list: [college.list[1], college.list[1]] })],
    ['빈 대학 id', withCollege({ list: [{ universityId: '', custom: [] }] })],
    ['모르는 환산 방법', withCollege({ basis: 'x' })],
    ['수능 등급 0', withCollege({ exam: { ...college.exam, 수학: 0 } })],
    ['수능 등급 10', withCollege({ exam: { ...college.exam, 수학: 10 } })],
    ['수능 등급 1.5', withCollege({ exam: { ...college.exam, 수학: 1.5 } })],
    ['컷 0.9', withTrack({ cut70: 0.9 })],
    ['컷 9.1', withTrack({ cut50: 9.1 })],
    ['모르는 유형', withTrack({ type: '논술' })],
    ['학년도가 글자', withTrack({ resultYear: '2026' })],
    ['메모 없음', withTrack({ minimumMemo: undefined })],
    ['같은 전형 id 두 번', withCollege({ list: [{ universityId: 'ajou', custom: [college.list[0].custom[0], college.list[0].custom[0]] }] })],
  ])('거절: %s', (_, value) => {
    expect(parseData(JSON.stringify(value))).toEqual({ ok: false, reason: expect.stringMatching(/[가-힣]/) })
  })
})

test('입결 컷 입력 해석', () => {
  expect(['1.62', '9', ' 1 ', '2.', '2.5'].map(parseCut)).toEqual([1.62, 9, 1, 2, 2.5])
  expect(['', '0.9', '9.1', 'abc', '1.625', '-2'].map(parseCut)).toEqual([null, null, null, null, null, null])
})
