import { average } from '../lib/average'
import { formatAverage } from '../lib/format'
import { nineByAverage, nineByRank } from '../lib/nineGrade'
import type { Course } from '../lib/types'

export function NineGradePanel({ courses }: { courses: Course[] }) {
  const byRank = nineByRank(courses)
  const byAverage = nineByAverage(average(courses))
  return (
    <>
      <p className="popover-title">9등급 환산</p>
      <div className="methods">
        <div>
          <h3>석차 기준</h3>
          <p className="converted">{formatAverage(byRank.average)}</p>
          <p className="reference">공식 환산이 아닌 참고값</p>
          <p>
            {byRank.used === 0
              ? '석차와 수강자 수를 넣은 과목이 있어야 계산해요.'
              : `${byRank.used}과목의 석차로 9등급을 구해 학점으로 가중평균했어요.`}
          </p>
          {byRank.excluded > 0 && <p>석차가 없거나 잘못된 {byRank.excluded}과목 제외</p>}
        </div>
        <div>
          <h3>평균 기준</h3>
          <p className="converted">
            {byAverage.kind === 'ok' ? formatAverage(byAverage.value) : byAverage.kind === 'outOfRange' ? '환산 범위 밖' : '–'}
          </p>
          <p className="reference">공식 환산이 아닌 참고값</p>
          <p>
            전 과목 평균을 환산표에 넣었어요. 평균 3.00까지 환산해요. 원래 표는 고1 공통 12과목 단순평균 기준이라 이 계산과 다를 수
            있어요.
          </p>
          {byAverage.kind === 'outOfRange' && <p>석차를 넣으면 석차 기준으로 볼 수 있어요.</p>}
          <p className="source">출처: 경기진학지도협의회 협력교 63개교 16,110명, 2025학년도 고1 공통 12과목 분석(블로그 재인용)</p>
        </div>
      </div>
    </>
  )
}
