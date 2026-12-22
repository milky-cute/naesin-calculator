import { useState } from 'react'
import { barHeight, breakdown, type BreakdownKind } from '../lib/breakdown'
import { formatAverage } from '../lib/format'
import type { Course } from '../lib/types'

const KINDS: [BreakdownKind, string][] = [
  ['year', '학년별'],
  ['semester', '학기별'],
  ['combo', '교과 조합별'],
]

export function BreakdownChart({ courses }: { courses: Course[] }) {
  const [kind, setKind] = useState<BreakdownKind>('year')
  return (
    <section id="breakdown" aria-labelledby="breakdown-title">
      <h2 id="breakdown-title">등급 비교</h2>
      <div className="semesters" role="group" aria-label="비교 기준">
        {KINDS.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)}>
            {label}
          </button>
        ))}
      </div>
      <ul className="bars">
        {breakdown(courses, kind).map(({ label, value }) => (
          <li key={label}>
            <span className="bar-label">{label}</span>
            <span className="bar-track">
              <strong>{formatAverage(value)}</strong>
              {value !== null && <span className="bar" style={{ height: `${barHeight(value)}%` }} />}
            </span>
          </li>
        ))}
      </ul>
      <p className="lead">막대가 높을수록 좋은 등급이에요.</p>
    </section>
  )
}
