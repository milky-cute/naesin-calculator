import { describe, expect, test } from 'vitest'
import { NINE_TABLE_MIN, nineByAverage } from '../nineGrade'
import { makeCourse } from '../testCourse'
import type { College } from '../types'
import { compareTrack, myNineGrade, verdict } from './compare'
import { admissions, extraCoursesOf } from './data'

const subjectsOf = (id: string) => admissions.tracks.find(t => t.id === id)!.subjects

describe('판정 기준', () => {
  test('d = −0.3과 0.2 경계', () => {
    expect(verdict(1.7, 2)).toEqual({ d: -0.3, label: '입결보다 여유' })
    expect(verdict(1.71, 2)).toEqual({ d: -0.29, label: '입결과 비슷' })
    expect(verdict(2.2, 2)).toEqual({ d: 0.2, label: '입결과 비슷' })
    expect(verdict(2.21, 2)).toEqual({ d: 0.21, label: '입결보다 부족' })
  })

  test('화면에 보이는 둘째 자리 값으로 판정한다', () => {
    expect(verdict(1.704, 2)).toEqual({ d: -0.3, label: '입결보다 여유' })
    expect(verdict(2.204, 2)).toEqual({ d: 0.2, label: '입결과 비슷' })
    expect(verdict(2.206, 2).label).toBe('입결보다 부족')
  })

  test('컷이 어떤 값이어도 경계가 소수 오차로 밀리지 않는다', () => {
    for (let c = 100; c <= 800; c++) {
      const cut = c / 100
      expect(verdict((c - 30) / 100, cut).label).toBe('입결보다 여유')
      expect(verdict((c + 20) / 100, cut).label).toBe('입결과 비슷')
      expect(verdict((c + 21) / 100, cut).label).toBe('입결보다 부족')
    }
  })
})

describe('내 환산값', () => {
  const courses = [
    makeCourse({ name: '공통국어1', group: '국어', credits: 4, grade: 1 }),
    makeCourse({ name: '정보', group: '기타', credits: 4, grade: 3 }),
    makeCourse({ name: '한국사1', group: '사회', credits: 4, grade: 2 }),
    makeCourse({ name: '통합사회1', group: '사회', credits: 4, grade: 3 }),
  ]
  const nine = (avg: number) => (nineByAverage(avg) as { value: number }).value

  test('전 과목, 또는 확인된 반영 교과만 쓴다', () => {
    expect(myNineGrade(courses, null, 'average')).toEqual({ kind: 'ok', value: nine(9 / 4), excluded: 0 })
    expect(myNineGrade(courses, subjectsOf('cau-1'), 'average')).toEqual({ kind: 'ok', value: nine(9 / 4), excluded: 0 })
    expect(myNineGrade(courses, subjectsOf('hanyang-1'), 'average')).toEqual({ kind: 'ok', value: nine(6 / 3), excluded: 0 })
    // 경희대 자연계열: 국어, 수학, 영어, 과학과 한국사
    expect(myNineGrade(courses, subjectsOf('khu-1'), 'average', extraCoursesOf('khu-1'))).toEqual({ kind: 'ok', value: nine(3 / 2), excluded: 0 })
  })

  test('석차 기준은 석차가 없는 과목 수를 알려준다', () => {
    const ranked = [{ ...courses[0], rank: 8, headcount: 200 }, courses[1]]
    expect(myNineGrade(ranked, null, 'rank')).toEqual({ kind: 'ok', value: 1, excluded: 1 })
    expect(myNineGrade(courses, null, 'rank')).toEqual({ kind: 'noRanks' })
  })

  test('쓸 성적이 없거나 환산 범위를 벗어나면 이유를 돌려준다', () => {
    expect(myNineGrade([], null, 'average')).toEqual({ kind: 'noGrades' })
    expect(myNineGrade([], null, 'rank')).toEqual({ kind: 'noGrades' })
    expect(myNineGrade([courses[1]], subjectsOf('hanyang-1'), 'average')).toEqual({ kind: 'noGrades' })
    expect(myNineGrade([makeCourse({ grade: 4 })], null, 'average')).toEqual({ kind: 'outOfRange' })
  })
})

describe('전형 비교', () => {
  const mine = { kind: 'ok', value: 1.39, excluded: 0 } as const
  const base = { type: '교과', cut70: 2, average: null, basis: 'average', mine } as const

  test('평균 기준에서 컷이 환산표의 최솟값보다 낮으면 판정하지 않는다', () => {
    const at = (basis: College['basis'], cut70: number) => compareTrack({ ...base, basis, cut70 })
    expect(at('average', 1.12)).toEqual({ kind: 'notJudged', why: 'belowTable' })
    expect(at('average', 1.38)).toEqual({ kind: 'notJudged', why: 'belowTable' })
    expect(at('average', 1.39)).toEqual({ kind: 'judged', d: 0, label: '입결과 비슷' })
    expect(at('rank', 1.12)).toEqual({ kind: 'judged', d: 0.27, label: '입결보다 부족' })
    // 최솟값은 환산표에서 온다: 전 과목 1등급의 환산값
    expect(nineByAverage(1)).toEqual({ kind: 'ok', value: NINE_TABLE_MIN })
  })

  test('종합과 과기원은 컷이 있어도 판정하지 않는다', () => {
    expect(compareTrack({ ...base, type: '종합' })).toEqual({ kind: 'notJudged', why: 'holistic' })
    expect(compareTrack({ ...base, type: '과기원', cut70: 1.1 })).toEqual({ kind: 'notJudged', why: 'holistic' })
  })

  test('평균만 있거나, 입결이나 내 값이 없으면 이유를 돌려준다', () => {
    const noMine = { kind: 'noGrades' } as const
    expect(compareTrack({ ...base, cut70: null, average: 1.54 })).toEqual({ kind: 'notJudged', why: 'averageOnly' })
    expect(compareTrack({ ...base, cut70: null, mine: noMine })).toEqual({ kind: 'notJudged', why: 'noResult' })
    expect(compareTrack({ ...base, cut70: 1.12, mine: noMine })).toEqual({ kind: 'notJudged', why: 'belowTable' })
    expect(compareTrack({ ...base, mine: noMine })).toEqual({ kind: 'notJudged', why: 'noMine' })
  })
})
