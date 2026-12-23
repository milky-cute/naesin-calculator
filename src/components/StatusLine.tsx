import { average } from '../lib/average'
import { basisText, overallNine, resolveBasis } from '../lib/college/basis'
import { formatAverage } from '../lib/format'
import type { AppData } from '../lib/types'

/** 모든 탭 위에 붙는 한 줄. 같은 숫자가 크게 나오는 홈에서는 숨긴다 */
export function StatusLine({ data }: { data: AppData }) {
  const basis = resolveBasis(data.courses, data.college.basis)
  const nine = overallNine(data.courses, basis)
  return (
    <p className="status">
      <span>
        평균 <b>{formatAverage(average(data.courses))}</b>
      </span>
      <span>
        9등급 환산 <b>{nine.outOfRange ? '범위 밖' : formatAverage(nine.value)}</b>{' '}
        <small>{basisText(basis, nine)}</small>
      </span>
    </p>
  )
}
