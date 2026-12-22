import type { Course } from './types'

/** 등급별 누적 비율(정수 퍼센트) */
export const CUTS5 = [10, 34, 66, 90, 100] as const
export const CUTS9 = [4, 11, 23, 40, 60, 77, 89, 96, 100] as const

const isCount = (n: number) => Number.isInteger(n) && n >= 1

/** 석차로 등급을 구한다. 입력이 잘못됐으면 null */
export function gradeFromRank(
  { rank, tieCount, headcount }: { rank: number; tieCount: number | null; headcount: number },
  cuts: readonly number[],
): number | null {
  const ties = tieCount ?? 1
  const last = rank + ties - 1
  if (![rank, ties, headcount].every(isCount) || last > headcount) return null

  const gradeAt = (position: number) => cuts.findIndex(cut => position <= Math.round((headcount * cut) / 100)) + 1
  const best = gradeAt(rank)
  if (best === gradeAt(last)) return best

  // 동점자가 경계에 걸치면 중간석차의 백분율로 정한다. 소수 오차가 없게 정수로 비교한다.
  return cuts.findIndex(cut => (2 * rank + ties - 1) * 50 <= cut * headcount) + 1
}

export function rankStatus({ rank, tieCount, headcount }: Course): 'empty' | 'incomplete' | 'invalid' | 'ok' {
  if (rank === null && tieCount === null && headcount === null) return 'empty'
  if (rank === null || headcount === null) return 'incomplete'
  return gradeFromRank({ rank, tieCount, headcount }, CUTS5) === null ? 'invalid' : 'ok'
}
