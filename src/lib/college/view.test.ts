import { expect, test } from 'vitest'
import { createDefaultData } from '../defaults'
import { makeCourse } from '../testCourse'
import type { AppData, CustomTrack } from '../types'
import { findItem } from './list'
import { admissions } from './data'
import { subjectsText, viewItem } from './view'

const custom: CustomTrack = { id: 'x1', unit: '가상학과', name: '', type: '교과', cut50: 2.4, cut70: 2.7, resultYear: 2026, minimumMemo: '3합 7' }
const base = createDefaultData()
const data = (patch: Partial<AppData['college']> = {}, courses = [makeCourse({ grade: 2, rank: 20, headcount: 200 })]): AppData => ({
  ...base,
  courses,
  college: {
    ...base.college,
    list: ['sogang', 'skku', 'hanyang', 'ajou'].map(universityId => ({ universityId, custom: universityId === 'ajou' ? [custom] : [] })),
    ...patch,
  },
})
const view = (id: string, d = data()) => viewItem(findItem(d.college, id)!, d)

test('조사한 전형', () => {
  // 20/200은 9등급으로 2등급이고 석차 기준이 자동으로 골라진다
  expect(view('sogang-1')).toMatchObject({
    title: '지역균형',
    university: '서강대학교',
    shortUniversity: '서강대',
    detailUnit: null,
    isCustom: false,
    cut: { label: '70%', value: 1.53 },
    mine: { kind: 'ok', value: 2 },
    verdict: { text: '부족' },
    minimum: { text: '최저 등급 입력' },
  })
})

test('모집단위가 여럿인 대학은 전형 줄에 모집단위를 붙인다', () => {
  expect(view('skku-1').detailUnit).toBe('자연과학계열')
  expect(view('skku-2').detailUnit).toBe('물리학과(전공예약)')
})

test('평균만 공개된 입결은 평균이라고 적는다', () => {
  expect(view('hanyang-1')).toMatchObject({ cut: { label: '평균', value: 1.54 }, verdict: { text: '참고만' } })
})

test('입결이 없으면 70% 칸이 비어 있다', () => {
  expect(view('skku-3').cut).toEqual({ label: '70%', value: null })
})

test('직접 입력한 전형은 전 과목으로 비교한다', () => {
  expect(view('x1')).toMatchObject({
    title: '이름 없는 전형',
    detailUnit: '가상학과',
    isCustom: true,
    cut: { label: '70%', value: 2.7 },
    verdict: { text: '여유' },
    minimum: { text: '최저 메모' },
  })
})

test('직접 고른 기준이 자동보다 우선한다', () => {
  // 5등급 평균 2.00은 환산표에서 3.16이다
  expect(view('sogang-1', data({ basis: 'average' })).mine).toMatchObject({ kind: 'ok', value: 3.16 })
})

test('원문을 찾지 못한 전형은 반영 교과가 없다고 단정하지 않는다', () => {
  const text = (id: string) => subjectsText(admissions.tracks.find(t => t.id === id)!)
  expect(text('kaist-1')).toBe('확인 필요')
  expect(text('snu-1')).toBe('서류를 종합해서 평가해 정해진 반영 교과가 없어요.')
  expect(text('sogang-1')).toContain('전 과목')
})
