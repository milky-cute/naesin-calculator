import { average, type SetId } from './average'
import { SEMESTERS, type Course } from './types'

export interface Point {
  /** 학기 번호 1~6 */
  x: number
  y: number
}

const THRESHOLD = 0.05 - 1e-9

export function trendPoints(courses: Course[], set: SetId): Point[] {
  return SEMESTERS.flatMap((semester, i) => {
    const y = average(courses.filter(c => c.semester === semester), set)
    return y === null ? [] : [{ x: i + 1, y }]
  })
}

/** 최소제곱 기울기로 판정한다. 등급은 작을수록 좋으므로 내려가면 상승이다 */
export function trendVerdict(points: Point[]): '상승' | '하락' | '유지' | null {
  if (points.length < 2) return null
  const mean = (pick: (p: Point) => number) => points.reduce((sum, p) => sum + pick(p), 0) / points.length
  const mx = mean(p => p.x)
  const my = mean(p => p.y)
  const slope = mean(p => (p.x - mx) * (p.y - my)) / mean(p => (p.x - mx) ** 2)
  if (slope <= -THRESHOLD) return '상승'
  if (slope >= THRESHOLD) return '하락'
  return '유지'
}
