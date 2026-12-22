import { average } from './average'
import { SEMESTERS, type Course, type SubjectGroup } from './types'

export type BreakdownKind = 'year' | 'semester' | 'combo'

export interface Bar {
  label: string
  value: number | null
}

/** groups가 null이면 전 과목 */
const COMBOS: { label: string; groups: SubjectGroup[] | null }[] = [
  { label: '전 과목', groups: null },
  { label: '국영수사과', groups: ['국어', '영어', '수학', '사회', '과학'] },
  { label: '국영수사', groups: ['국어', '영어', '수학', '사회'] },
  { label: '국영수과', groups: ['국어', '영어', '수학', '과학'] },
  { label: '국영수', groups: ['국어', '영어', '수학'] },
]

export function breakdown(courses: Course[], kind: BreakdownKind): Bar[] {
  switch (kind) {
    case 'year':
      return [
        ...['1', '2', '3'].map(year => ({
          label: `${year}학년`,
          value: average(courses.filter(c => c.semester.startsWith(year))),
        })),
        { label: '종합', value: average(courses) },
      ]
    case 'semester':
      return SEMESTERS.map(s => ({ label: s, value: average(courses.filter(c => c.semester === s)) }))
    case 'combo':
      return COMBOS.map(({ label, groups }) => ({
        label,
        value: average(groups ? courses.filter(c => groups.includes(c.group)) : courses),
      }))
  }
}

/** 막대 높이(%). 1등급이 100, 5등급이 20 */
export const barHeight = (value: number) => (6 - value) * 20
