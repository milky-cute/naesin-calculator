import { useEffect, useRef, useState } from 'react'
import { SETS, type SetId } from '../lib/average'
import { formatAverage } from '../lib/format'
import { trendPoints, trendVerdict, type Point } from '../lib/trend'
import { GRADES, SEMESTERS, type Course } from '../lib/types'
import { Info } from './Info'

export const LINES: SetId[] = ['all', 'kem', 'ms']
const DASHES: Partial<Record<SetId, string>> = { kem: '10 5', ms: '2 5' }
const TOP = 12
const BOTTOM = 32
const LEFT = 32
/** 이보다 좁으면 끝 이름표를 빼고 화면 폭을 다 쓴다. 아래 범례가 이름을 알려준다 */
const NARROW = 480
const LABEL_GAP = 20

function Marker({ set, x, y }: { set: SetId; x: number; y: number }) {
  const className = `marker ${set}`
  if (set === 'all') return <circle className={className} cx={x} cy={y} r={5.5} />
  if (set === 'kem') return <rect className={className} x={x - 5} y={y - 5} width={10} height={10} />
  return <path className={className} d={`M${x} ${y - 6.5}l6.5 11h-13z`} />
}

/** 이름표가 겹치지 않게 위에서부터 간격을 벌린다 */
function spread(ends: { set: SetId; x: number; y: number }[], bottom: number) {
  const sorted = ends.toSorted((a, b) => a.y - b.y).map(end => ({ ...end, labelY: end.y }))
  for (let i = 1; i < sorted.length; i++) sorted[i].labelY = Math.max(sorted[i].labelY, sorted[i - 1].labelY + LABEL_GAP)
  const overflow = (sorted.at(-1)?.labelY ?? 0) - bottom
  if (overflow > 0) for (const end of sorted) end.labelY -= overflow
  return sorted
}

export function TrendChart({ courses }: { courses: Course[] }) {
  const plot = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      // 다른 탭을 보는 동안에는 폭이 0이다
      const measured = Math.round(entry.contentRect.width)
      if (measured > 0) setWidth(Math.max(260, measured))
    })
    if (plot.current) observer.observe(plot.current)
    return () => observer.disconnect()
  }, [])

  const narrow = width < NARROW
  const height = narrow ? 220 : 252
  const right = narrow ? 16 : 88
  const px = (x: number) => LEFT + ((x - 1) / (SEMESTERS.length - 1)) * (width - LEFT - right)
  const py = (y: number) => TOP + ((y - 1) / 4) * (height - TOP - BOTTOM)
  const lines = LINES.map(set => ({ set, points: trendPoints(courses, set) }))
  const drawn = lines.filter(l => l.points.length > 0)
  const ends = spread(
    drawn.map(({ set, points }) => {
      const last = points[points.length - 1]
      return { set, x: px(last.x), y: py(last.y) }
    }),
    height - BOTTOM,
  )
  const valueAt = (points: Point[], x: number) => points.find(p => p.x === x)?.y ?? null
  const step = (width - LEFT - right) / (SEMESTERS.length - 1)

  return (
    <section aria-labelledby="trend-title">
      <div className="head start">
        <h2 id="trend-title">추이</h2>
        <Info label="추이">
          <p className="popover-title">추이</p>
          <p>학기별 평균이 그리는 선의 기울기로 판정해요. 등급 숫자가 작아지는 쪽이 상승이에요. 학기별 숫자는 아래 자세히 보기의 표에 있어요.</p>
        </Info>
      </div>
      <div className="plot" ref={plot} onPointerLeave={() => setActive(null)}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
          {GRADES.map(g => (
            <g key={g}>
              <path className="grid" d={`M${LEFT} ${py(g)}H${width - right}`} />
              <text x={LEFT - 10} y={py(g)} dy="0.35em" textAnchor="end">
                {g}
              </text>
            </g>
          ))}
          {SEMESTERS.map((s, i) => (
            <text key={s} x={px(i + 1)} y={height - 10} textAnchor="middle">
              {s}
            </text>
          ))}
          {active !== null && <path className="crosshair" d={`M${px(active)} ${TOP}V${height - BOTTOM}`} />}
          {drawn.map(({ set, points }) => (
            <path
              key={set}
              className={`line ${set}`}
              strokeDasharray={DASHES[set]}
              d={points.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.x)} ${py(p.y)}`).join('')}
            />
          ))}
          {drawn.map(({ set, points }) => points.map(p => <Marker key={`${set}${p.x}`} set={set} x={px(p.x)} y={py(p.y)} />))}
          {!narrow && ends.map(({ set, x, y, labelY }) => (
            <g key={set}>
              {Math.abs(labelY - y) > 2 && <path className="leader" d={`M${x + 8} ${y}L${x + 18} ${labelY}`} />}
              <text className="name" x={x + (Math.abs(labelY - y) > 2 ? 21 : 13)} y={labelY} dy="0.35em">
                {SETS[set].label}
              </text>
            </g>
          ))}
          {SEMESTERS.map((s, i) => (
            <rect
              key={s}
              fill="transparent"
              x={px(i + 1) - step / 2}
              y={0}
              width={step}
              height={height}
              onPointerEnter={() => setActive(i + 1)}
              onPointerDown={() => setActive(i + 1)}
            />
          ))}
        </svg>
        {active !== null && drawn.some(l => valueAt(l.points, active) !== null) && (
          <div className="tooltip" style={active <= 3 ? { left: px(active) + 14 } : { right: width - px(active) + 14 }} aria-hidden="true">
            <b>{SEMESTERS[active - 1]}</b>
            {lines.map(({ set, points }) => (
              <span key={set}>
                {SETS[set].label} <strong>{formatAverage(valueAt(points, active))}</strong>
              </span>
            ))}
          </div>
        )}
        {drawn.length === 0 && <p className="plot-empty">성적을 입력하면 학기별 평균이 그려져요.</p>}
      </div>
      <ul className="verdicts">
        {lines.map(({ set, points }) => (
          <li key={set}>
            <svg width="40" height="16" aria-hidden="true">
              <path className={`line ${set}`} d="M2 8H38" strokeDasharray={DASHES[set]} />
              <Marker set={set} x={20} y={8} />
            </svg>
            <span>{SETS[set].label}</span>
            <strong>{trendVerdict(points) ?? '두 학기부터 판정'}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}
