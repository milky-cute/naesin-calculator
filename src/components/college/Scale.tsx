import { formatAverage } from '../../lib/format'
import { gradeScale } from '../../lib/college/scale'
import type { TrackView } from '../../lib/college/view'

/** 내 환산값과 컷을 한 선 위에 찍는다. 값이 없으면 점도 없다 */
export function Scale({ view }: { view: TrackView }) {
  const mine = view.mine.kind === 'ok' ? view.mine.value : null
  const cuts = [
    { key: 'half', label: '50% 컷', value: view.cut50 },
    { key: 'seventy', label: '70% 컷', value: view.cut70 },
    { key: 'mean', label: '입결 평균', value: view.average },
  ].flatMap(cut => (cut.value === null ? [] : [{ ...cut, value: cut.value }]))
  if (mine === null && cuts.length === 0) return null

  const { max, percent } = gradeScale([...cuts.map(c => c.value), ...(mine === null ? [] : [mine])])
  return (
    <>
      <div className="scale" aria-hidden="true">
        <span className="scale-axis" />
        {Array.from({ length: max }, (_, i) => i + 1).map(n => (
          <span key={n} className="scale-tick" style={{ left: `${percent(n)}%` }}>
            <span>{max > 5 ? n : `${n}등급`}</span>
          </span>
        ))}
        {mine !== null && (
          <>
            {/* 양 끝에서도 글자가 창 밖으로 나가지 않게 한다 */}
            <span className="scale-mine" style={{ left: `clamp(3rem, ${percent(mine)}%, 100% - 3rem)` }}>
              내 환산값 <b>{formatAverage(mine)}</b>
            </span>
            <span className="dot mine" style={{ left: `${percent(mine)}%` }} />
          </>
        )}
        {cuts.map(({ key, value }) => (
          <span key={key} className={`dot ${key}`} style={{ left: `${percent(value)}%` }} />
        ))}
      </div>
      <ul className="scale-key">
        {mine !== null && <li className="visually-hidden">내 환산값 {formatAverage(mine)}</li>}
        {cuts.map(({ key, label, value }) => (
          <li key={key}>
            <span className={`dot ${key}`} aria-hidden="true" />
            <span>
              {label} <b>{formatAverage(value)}</b>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
