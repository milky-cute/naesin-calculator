import { describe, expect, test } from 'vitest'
import { createEmptyCollege } from '../defaults'
import { EXAM_AREAS, type College } from '../types'
import { compareTrack, type MyNineGrade } from './compare'
import { admissions } from './data'
import { customMinimumLabel, minimumLabel, trackLabel } from './labels'

const ok = (value: number): MyNineGrade => ({ kind: 'ok', value, excluded: 0 })
const label = (mine: MyNineGrade, over: Partial<Parameters<typeof compareTrack>[0]> = {}) =>
  trackLabel(compareTrack({ type: '교과', cut70: 2, average: null, basis: 'rank', mine, ...over }), mine)

describe('판정의 짧은 표시', () => {
  test.each<[string, ReturnType<typeof label>, string, string]>([
    ['-0.30', label(ok(1.7)), 'comfortable', '여유'],
    ['+0.20', label(ok(2.2)), 'similar', '비슷'],
    ['+0.21', label(ok(2.21)), 'short', '부족'],
    ['종합', label(ok(2), { type: '종합' }), 'reference', '참고만'],
    ['과기원, 입결 없음', label(ok(2), { type: '과기원', cut70: null }), 'reference', '참고만'],
    ['평균만 공개', label(ok(2), { cut70: null, average: 1.7 }), 'reference', '참고만'],
    ['입결 없음', label(ok(2), { cut70: null }), 'noData', '자료 없음'],
    ['컷이 환산표보다 낮음', label(ok(2), { cut70: 1.12, basis: 'average' }), 'needRank', '석차로 확인'],
    ['내 평균이 3.00 초과', label({ kind: 'outOfRange' }, { basis: 'average' }), 'needRank', '석차로 확인'],
    ['성적 없음', label({ kind: 'noGrades' }), 'needGrades', '성적 필요'],
    ['석차 없음', label({ kind: 'noRanks' }), 'needGrades', '성적 필요'],
  ])('%s', (_, got, tone, text) => {
    expect(got).toEqual({ tone, text })
  })
})

const minimum = (id: string) => admissions.tracks.find(t => t.id === id)!.minimum
/** 국어, 수학, 영어, 사회탐구, 과학탐구, 한국사 순서 */
const exam = (...grades: (number | null)[]) => Object.fromEntries(EXAM_AREAS.map((a, i) => [a, grades[i]])) as College['exam']

describe('최저의 짧은 표시', () => {
  test.each<[string, string, College['exam'], string, string]>([
    ['충족', 'yonsei-1', exam(9, 3, 3, 9, 2, 4), 'met', '최저 충족'],
    ['등급 합만 모자람', 'uos-1', exam(3, 3, 9, 9, 2, 4), 'unmet', '최저 1등급 부족'],
    ['등급 합이 둘 모자람', 'uos-1', exam(3, 4, 9, 9, 2, 4), 'unmet', '최저 2등급 부족'],
    ['영어가 모자람', 'yonsei-1', exam(1, 1, 4, 1, 1, 4), 'unmet', '최저 미충족'],
    ['한국사가 모자람', 'uos-1', exam(2, 3, 9, 9, 2, 5), 'unmet', '최저 미충족'],
    ['필수인 수학 때문에만 모자람', 'hanyang-2', exam(1, 6, 1, 1, 1, 4), 'unmet', '최저 미충족'],
    ['각각의 등급이 모자람', 'sogang-1', exam(3, 3, 9, 4, 9, 4), 'unmet', '최저 미충족'],
    ['최저 없음', 'yonsei-3', exam(1, 1, 1, 1, 1, 1), 'none', '최저 없음'],
    ['빈칸', 'yonsei-1', createEmptyCollege().exam, 'input', '최저 등급 입력'],
    ['미확인', 'kaist-1', exam(1, 1, 1, 1, 1, 1), 'unknown', '최저 확인 필요'],
  ])('%s', (_, id, grades, tone, text) => {
    expect(minimumLabel(minimum(id), grades)).toEqual({ tone, text })
  })

  test('직접 입력한 전형은 메모가 있는지만 알린다', () => {
    expect(customMinimumLabel('3합 7')).toEqual({ tone: 'unknown', text: '최저 메모' })
    expect(customMinimumLabel('  ')).toEqual({ tone: 'unknown', text: '최저 확인 필요' })
  })
})
