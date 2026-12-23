import { SETS } from '../lib/average'
import { formatAverage } from '../lib/format'
import { trendPoints } from '../lib/trend'
import { SEMESTERS, type Course } from '../lib/types'
import { LINES } from './TrendChart'

export function TrendTable({ courses }: { courses: Course[] }) {
  const lines = LINES.map(set => ({ set, points: trendPoints(courses, set) }))
  return (
    <table className="trend-table">
      <caption>학기별 평균 등급</caption>
      <thead>
        <tr>
          <th scope="col">학기</th>
          {LINES.map(set => (
            <th key={set} scope="col">
              {SETS[set].label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {SEMESTERS.map((s, i) => (
          <tr key={s}>
            <th scope="row">{s}</th>
            {lines.map(({ set, points }) => (
              <td key={set}>{formatAverage(points.find(p => p.x === i + 1)?.y ?? null)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
