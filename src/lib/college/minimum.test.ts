import { describe, expect, test } from 'vitest'
import { createEmptyCollege } from '../defaults'
import { EXAM_AREAS, type College } from '../types'
import { admissions } from './data'
import { evaluateMinimum } from './minimum'

type Grade = number | null
/** 국어, 수학, 영어, 사회탐구, 과학탐구, 한국사 순서 */
const exam = (...grades: Grade[]) => Object.fromEntries(EXAM_AREAS.map((a, i) => [a, grades[i]])) as College['exam']
const empty = createEmptyCollege().exam
const minimum = (id: string) => admissions.tracks.find(t => t.id === id)!.minimum

/** 전형마다 겨우 충족하는 등급과 1등급이 모자란 등급 */
const BOUNDARIES: Record<string, [met: number[], short: number[]]> = {
  'yonsei-1': [[9, 3, 3, 9, 2, 4], [9, 3, 3, 9, 3, 4]],
  'yonsei-2': [[9, 3, 3, 9, 2, 4], [9, 3, 3, 9, 3, 4]],
  'korea-2': [[2, 2, 2, 3, 9, 4], [2, 2, 3, 3, 9, 4]],
  'sogang-1': [[3, 3, 9, 3, 9, 4], [3, 3, 9, 4, 9, 4]],
  'skku-1': [[9, 2, 3, 9, 2, 9], [9, 3, 3, 9, 2, 9]],
  'skku-2': [[9, 2, 3, 9, 2, 9], [9, 3, 3, 9, 2, 9]],
  'skku-3': [[9, 2, 2, 9, 2, 9], [9, 2, 3, 9, 2, 9]],
  'hanyang-1': [[3, 3, 9, 9, 3, 9], [3, 4, 3, 9, 3, 9]],
  'hanyang-2': [[2, 3, 9, 2, 9, 9], [2, 4, 2, 2, 9, 9]],
  'cau-1': [[9, 9, 3, 2, 2, 4], [9, 9, 3, 2, 3, 4]],
  'khu-1': [[9, 3, 9, 9, 2, 5], [9, 3, 9, 9, 3, 5]],
  'khu-3': [[9, 3, 9, 9, 2, 5], [9, 3, 9, 9, 3, 5]],
  'khu-4': [[9, 3, 9, 9, 2, 5], [9, 3, 9, 9, 3, 5]],
  'khu-6': [[9, 3, 9, 9, 2, 5], [9, 3, 9, 9, 3, 5]],
  'uos-1': [[2, 3, 9, 9, 2, 4], [3, 3, 9, 9, 2, 4]],
  'konkuk-1': [[9, 3, 9, 4, 9, 1], [9, 4, 9, 4, 9, 1]],
  'postech-2': [[9, 2, 2, 1, 9, 9], [9, 3, 2, 1, 9, 9]],
}

describe('확정된 최저 규칙의 경계', () => {
  test('확정 규칙이 있는 전형이 모두 경계 표에 있다', () => {
    const confirmed = admissions.tracks.filter(t => t.minimum.rule).map(t => t.id)
    expect(Object.keys(BOUNDARIES).toSorted()).toEqual(confirmed.toSorted())
  })

  test.each(Object.entries(BOUNDARIES))('%s', (id, [met, short]) => {
    expect(evaluateMinimum(minimum(id), exam(...met))).toEqual({ kind: 'met' })
    expect(evaluateMinimum(minimum(id), exam(...short))).toMatchObject({ kind: 'unmet', lacking: 1 })
  })
})

describe('조건별 계산', () => {
  test('영어와 한국사 별도 조건은 따로 센다', () => {
    expect(evaluateMinimum(minimum('yonsei-1'), exam(1, 1, 4, 1, 1, 5))).toEqual({
      kind: 'unmet',
      lacking: 2,
      reasons: ['영어 1등급 부족', '한국사 1등급 부족'],
    })
  })

  test('합이 넘친 만큼과 별도 조건을 더한다', () => {
    expect(evaluateMinimum(minimum('uos-1'), exam(4, 3, 9, 9, 2, 6))).toEqual({
      kind: 'unmet',
      lacking: 4,
      reasons: ['등급 합 2 초과', '한국사 2등급 부족'],
    })
  })

  test('각각의 기준은 모자란 등급을 모두 더한다', () => {
    expect(evaluateMinimum(minimum('sogang-1'), exam(3, 4, 5, 9, 9, 4))).toEqual({
      kind: 'unmet',
      lacking: 3,
      reasons: ['기준보다 3등급 부족'],
    })
  })

  test('필수인 수학은 다른 영역이 더 좋아도 들어간다', () => {
    expect(evaluateMinimum(minimum('hanyang-2'), exam(1, 7, 1, 1, 1, 9))).toMatchObject({ kind: 'unmet', lacking: 2 })
  })

  test('탐구는 전형에 따라 한 과목만, 또는 두 과목을 따로 고른다', () => {
    expect(evaluateMinimum(minimum('sogang-1'), exam(3, 9, 9, 3, 3, 4)).kind).toBe('unmet')
    expect(evaluateMinimum(minimum('cau-1'), exam(3, 9, 9, 2, 2, 4)).kind).toBe('met')
  })
})

describe('판정하지 않는 경우', () => {
  test('쓰는 영역이 비어 있으면 그 영역을 알려준다', () => {
    expect(evaluateMinimum(minimum('sogang-1'), exam(3, null, 3, 3, 3, null))).toEqual({ kind: 'needInput', areas: ['수학', '한국사'] })
    expect(evaluateMinimum(minimum('sogang-1'), exam(3, 3, 3, 3, null, 4))).toEqual({ kind: 'needInput', areas: ['과학탐구'] })
  })

  test('쓰지 않는 영역은 비어 있어도 된다', () => {
    expect(evaluateMinimum(minimum('postech-2'), exam(1, 1, 1, null, 1, null)).kind).toBe('met')
  })

  test('최저 없음과 확인 필요', () => {
    expect(evaluateMinimum(minimum('snu-1'), empty)).toEqual({ kind: 'none' })
    expect(evaluateMinimum(minimum('gist-1'), empty)).toEqual({ kind: 'unknown' })
  })
})
