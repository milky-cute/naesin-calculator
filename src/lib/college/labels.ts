import type { College } from '../types'
import type { Comparison, MyNineGrade, VerdictLabel } from './compare'
import type { Minimum } from './data'
import { evaluateMinimum } from './minimum'

export type VerdictTone = 'comfortable' | 'similar' | 'short' | 'reference' | 'needRank' | 'needGrades' | 'noData'
export type MinimumTone = 'met' | 'unmet' | 'none' | 'input' | 'unknown'
export interface ShortLabel<Tone> {
  tone: Tone
  text: string
}

const JUDGED: Record<VerdictLabel, ShortLabel<VerdictTone>> = {
  '입결보다 여유': { tone: 'comfortable', text: '여유' },
  '입결과 비슷': { tone: 'similar', text: '비슷' },
  '입결보다 부족': { tone: 'short', text: '부족' },
}
const REFERENCE: ShortLabel<VerdictTone> = { tone: 'reference', text: '참고만' }
const NEED_RANK: ShortLabel<VerdictTone> = { tone: 'needRank', text: '석차로 확인' }

/** 판정 결과를 목록에 쓸 짧은 말로 바꾼다 */
export function trackLabel(comparison: Comparison, mine: MyNineGrade): ShortLabel<VerdictTone> {
  if (comparison.kind === 'judged') return JUDGED[comparison.label]
  switch (comparison.why) {
    case 'holistic':
    case 'averageOnly':
      return REFERENCE
    case 'noResult':
      return { tone: 'noData', text: '자료 없음' }
    case 'belowTable':
      return NEED_RANK
    case 'noMine':
      return mine.kind === 'outOfRange' ? NEED_RANK : { tone: 'needGrades', text: '성적 필요' }
  }
}

/** 등급 합만 모자라면 모자란 등급 수를 알리고, 다른 조건이 걸리면 "미충족"이라고만 한다 */
export function minimumLabel(minimum: Minimum, exam: College['exam']): ShortLabel<MinimumTone> {
  const result = evaluateMinimum(minimum, exam)
  switch (result.kind) {
    case 'met':
      return { tone: 'met', text: '최저 충족' }
    case 'none':
      return { tone: 'none', text: '최저 없음' }
    case 'needInput':
      return { tone: 'input', text: '최저 등급 입력' }
    case 'unknown':
      return { tone: 'unknown', text: '최저 확인 필요' }
    case 'unmet':
      return { tone: 'unmet', text: onlySumShort(minimum, exam) ? `최저 ${result.lacking}등급 부족` : '최저 미충족' }
  }
}

function onlySumShort(minimum: Minimum, exam: College['exam']): boolean {
  const { rule } = minimum
  if (rule?.sumMax === undefined) return false
  const without = (patch: Partial<typeof rule>) => evaluateMinimum({ ...minimum, rule: { ...rule, ...patch } }, exam).kind
  // 합 조건을 풀면 충족이고(별도 등급은 문제없음), 필수 영역을 풀어도 합이 모자란다
  return without({ sumMax: Infinity }) === 'met' && without({ required: [] }) === 'unmet'
}

export const customMinimumLabel = (memo: string): ShortLabel<MinimumTone> => ({
  tone: 'unknown',
  text: memo.trim() === '' ? '최저 확인 필요' : '최저 메모',
})
