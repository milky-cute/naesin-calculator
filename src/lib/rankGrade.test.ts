import { expect, test } from 'vitest'
import { CUTS5, CUTS9, gradeFromRank, rankStatus } from './rankGrade'
import { makeCourse } from './testCourse'

const g5 = (rank: number, tieCount: number | null, headcount = 200) => gradeFromRank({ rank, tieCount, headcount }, CUTS5)
const g9 = (rank: number) => gradeFromRank({ rank, tieCount: 1, headcount: 200 }, CUTS9)

test('5등급제: 석차와 동점자로 등급을 구한다', () => {
  expect([g5(20, 1), g5(21, 1), g5(18, 5), g5(18, 6), g5(20, null)]).toEqual([1, 2, 1, 2, 1])
})

test('9등급제 경계', () => {
  expect([g9(8), g9(9), g9(200)]).toEqual([1, 2, 9])
})

test('작은 과목은 1등급 인원이 0명일 수 있다', () => {
  // 누적 인원 0, 1, 2, 3, 3
  expect([g5(1, 1, 3), g5(2, 1, 3), g5(3, 1, 3)]).toEqual([2, 3, 4])
})

test('전원이 동점이면 중간석차로 등급을 낸다', () => {
  expect(g5(1, 200)).toBe(3)
  expect(g5(1, 1, 1)).toBe(3)
})

test('잘못된 입력은 null이다', () => {
  expect([g5(201, 1), g5(199, 3), g5(0, 1), g5(1.5, 1), g5(1, 0)]).toEqual([null, null, null, null, null])
})

test('석차 입력 상태', () => {
  const status = (rank: number | null, tieCount: number | null, headcount: number | null) =>
    rankStatus(makeCourse({ rank, tieCount, headcount }))
  expect([status(null, null, null), status(5, null, null), status(201, 1, 200), status(20, null, 200)]).toEqual([
    'empty',
    'incomplete',
    'invalid',
    'ok',
  ])
})
