import { expect, test } from 'vitest'
import { barHeight, breakdown } from './breakdown'
import { makeCourse } from './testCourse'

const courses = [
  makeCourse({ semester: '1-1', group: '국어', credits: 4, grade: 2 }),
  makeCourse({ semester: '1-2', group: '수학', credits: 2, grade: 5 }),
  makeCourse({ semester: '2-1', group: '사회', credits: 4, grade: 3 }),
  makeCourse({ semester: '2-1', group: '과학', credits: 1, grade: 4 }),
  makeCourse({ semester: '2-2', group: '기타', credits: 3, grade: 1 }),
  makeCourse({ semester: '3-1', group: '영어', credits: 4, grade: null }),
  makeCourse({ semester: '3-1', group: '과학', credits: 1, grade: 'none' }),
]

test('학년별 평균과 종합: 학기 평균의 평균이 아니라 학점으로 가중한다', () => {
  expect(breakdown(courses, 'year')).toEqual([
    { label: '1학년', value: 18 / 6 },
    { label: '2학년', value: 19 / 8 },
    { label: '3학년', value: null },
    { label: '종합', value: 37 / 14 },
  ])
})

test('학기별 평균: 성적이 없는 학기는 null이다', () => {
  expect(breakdown(courses, 'semester')).toEqual([
    { label: '1-1', value: 2 },
    { label: '1-2', value: 5 },
    { label: '2-1', value: 16 / 5 },
    { label: '2-2', value: 1 },
    { label: '3-1', value: null },
    { label: '3-2', value: null },
  ])
})

test('교과 조합별 평균', () => {
  expect(breakdown(courses, 'combo')).toEqual([
    { label: '전 과목', value: 37 / 14 },
    { label: '국영수사과', value: 34 / 11 },
    { label: '국영수사', value: 30 / 10 },
    { label: '국영수과', value: 22 / 7 },
    { label: '국영수', value: 18 / 6 },
  ])
})

test('막대는 좋은 등급일수록 높고, 5등급도 보인다', () => {
  expect([barHeight(1), barHeight(3), barHeight(5)]).toEqual([100, 60, 20])
})
