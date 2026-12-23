import { average } from '../lib/average'
import { overallNine, resolveBasis } from '../lib/college/basis'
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
        <small>{basis === 'rank' ? `석차 ${nine.used}/${nine.total}과목` : '평균 기준'}</small>
      </span>
    </p>
  )
}
