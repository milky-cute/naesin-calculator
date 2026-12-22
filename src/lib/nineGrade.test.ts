import { expect, test } from 'vitest'
import { nineByAverage, nineByRank } from './nineGrade'
import { makeCourse } from './testCourse'

test('평균 기준: 표를 선형보간한다', () => {
  expect(nineByAverage(1.375)).toMatchObject({ kind: 'ok', value: expect.closeTo(2.105, 3) })
  expect(nineByAverage(1)).toEqual({ kind: 'ok', value: 1.39 })
  expect(nineByAverage(3)).toEqual({ kind: 'ok', value: 4.75 })
})

test('평균 기준: 범위 밖과 값 없음', () => {
  expect(nineByAverage(3.01)).toEqual({ kind: 'outOfRange' })
  expect(nineByAverage(null)).toEqual({ kind: 'none' })
})

test('석차 기준: 석차가 있는 과목만 가중평균하고 나머지는 제외 수로 센다', () => {
  const courses = [
    makeCourse({ credits: 4, grade: 1, rank: 8, headcount: 200 }),
    makeCourse({ credits: 2, grade: 1, rank: 9, headcount: 200 }),
    makeCourse({ credits: 4, grade: 2 }),
    makeCourse({ credits: 4, grade: null, rank: 1, headcount: 200 }),
  ]
  expect(nineByRank(courses)).toEqual({ average: 8 / 6, used: 2, excluded: 1 })
})

test('석차 기준: 잘못된 석차는 제외하고, 쓸 과목이 없으면 null이다', () => {
  expect(nineByRank([makeCourse({ grade: 1, rank: 201, headcount: 200 })])).toEqual({ average: null, used: 0, excluded: 1 })
  expect(nineByRank([])).toEqual({ average: null, used: 0, excluded: 0 })
})
