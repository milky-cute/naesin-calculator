import type { ReactNode } from 'react'
import type { MinimumTone, ShortLabel, VerdictTone } from '../../lib/college/labels'

const dash = <path className="stroke" d="M2 7h10" />
const dotted = <circle className="stroke" cx="7" cy="7" r="5" strokeDasharray="2.5 2" />

/** 색을 구별하지 못해도 읽히도록 뜻마다 모양이 다르다 */
const SHAPES: Record<VerdictTone | MinimumTone, ReactNode> = {
  comfortable: <circle className="fill" cx="7" cy="7" r="5.5" />,
  similar: (
    <>
      <circle className="stroke" cx="7" cy="7" r="5" />
      <path className="fill" d="M7 2a5 5 0 0 0 0 10z" />
    </>
  ),
  short: <path className="fill" d="M1.5 2.5h11L7 12.5z" />,
  reference: dash,
  needRank: dotted,
  needGrades: dotted,
  noData: dotted,
  met: <path className="stroke" d="M2 7.5l3.5 3.5L12 3.5" />,
  unmet: <path className="stroke" d="M3 3l8 8M11 3l-8 8" />,
  none: dash,
  input: dotted,
  unknown: dotted,
}

export function Badge({ label }: { label: ShortLabel<VerdictTone | MinimumTone> }) {
  return (
    <span className={`badge ${label.tone}`}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        {SHAPES[label.tone]}
      </svg>
      {label.text}
    </span>
  )
}
