import { useRef, type Dispatch } from 'react'
import { average, isGraded, SETS, type SetId } from '../lib/average'
import { basisText, overallNine, resolveBasis } from '../lib/college/basis'
import { buildList } from '../lib/college/list'
import { formatAverage } from '../lib/format'
import type { Route } from '../lib/route'
import type { AppData } from '../lib/types'
import type { Action } from '../state'
import { useMinWidth } from '../useMinWidth'
import { BreakdownChart } from './BreakdownChart'
import { TrackLine } from './college/TrackLine'
import { Info } from './Info'
import { NineGradePanel } from './NineGradePanel'
import { Ruler } from './Summary'
import { TrendChart } from './TrendChart'
import { TrendTable } from './TrendTable'

const OTHERS: SetId[] = ['kem', 'kems', 'ms']
const STEPS = [
  ['성적 넣기', '과목마다 등급을 눌러요'],
  ['목표 정하기', '남은 학점에서 받아야 할 평균을 계산해요'],
  ['대학 추가하기', '입결과 수능 최저를 비교해요'],
]

interface Props {
  data: AppData
  dispatch: Dispatch<Action>
  go(route: Route): void
}

export function Home({ data, dispatch, go }: Props) {
  const { courses, college } = data
  const isWide = useMinWidth(64)
  const picks = useRef<HTMLElement>(null)
  if (!courses.some(isGraded)) {
    return (
      <div className="steps">
        <h2>세 단계면 끝나요</h2>
        <ol>
          {STEPS.map(([title, body]) => (
            <li key={title}>
              <b>{title}</b>
              <span>{body}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="primary" onClick={() => go({ tab: 'grades', detail: null })}>
          성적 넣기 시작
        </button>
      </div>
    )
  }

  const all = average(courses)
  const basis = resolveBasis(courses, college.basis)
  const nine = overallNine(courses, basis)
  const { starred } = buildList(college, '전체')
  const openCollege = () => go({ tab: 'college', detail: null })

  /** 별을 끄면 줄이 사라지므로 키보드를 다음 줄로 옮긴다 */
  const unstar = (id: string, index: number) => {
    dispatch({ type: 'toggleStar', id })
    setTimeout(() => {
      const stars = picks.current?.querySelectorAll<HTMLElement>('.star') ?? []
      const target = stars[Math.min(index, stars.length - 1)] ?? picks.current?.querySelector<HTMLElement>('.head button')
      target?.focus()
    })
  }

  const comparison = (
    <div className="more-body">
      <BreakdownChart courses={courses} />
      <TrendTable courses={courses} />
    </div>
  )

  return (
    <>
      <div className="overview">
        <section aria-labelledby="average-title">
          <h2 id="average-title">전 과목 평균</h2>
          <p className="big">{formatAverage(all)}</p>
          <Ruler value={all} numbered />
          <dl className="averages">
            <div>
              <dt>
                9등급 환산{' '}
                <Info label="9등급 환산">
                  <NineGradePanel courses={courses} />
                </Info>
              </dt>
              <dd>
                {nine.outOfRange ? '범위 밖' : formatAverage(nine.value)}
                <small>{basisText(basis, nine)}</small>
              </dd>
            </div>
            {OTHERS.map(set => (
              <div key={set}>
                <dt>{SETS[set].label}</dt>
                <dd>{formatAverage(average(courses, set))}</dd>
              </div>
            ))}
          </dl>
        </section>
        <TrendChart courses={courses} />
      </div>

      <section className="picks" ref={picks} aria-labelledby="picks-title">
        <div className="head">
          <h2 id="picks-title">관심 전형</h2>
          <button type="button" className="text" onClick={openCollege}>
            대학에서 모두 보기
          </button>
        </div>
        {starred.length === 0 ? (
          <p className="empty">대학 탭에서 별을 누른 전형이 여기에 모여요.</p>
        ) : (
          <ul className="lines">
            {starred.map((item, i) => (
              <TrackLine
                key={item.id}
                item={item}
                data={data}
                starred
                withUniversity
                onStar={() => unstar(item.id, i)}
                // 뒤로 가기를 누르면 상세 창만 닫히고 대학 목록이 남도록 두 번에 나눠 옮긴다
                onOpen={() => {
                  openCollege()
                  go({ tab: 'college', detail: item.id })
                }}
              />
            ))}
          </ul>
        )}
      </section>

      {isWide ? (
        <div className="more">{comparison}</div>
      ) : (
        <details className="more">
          <summary>자세히 보기: 등급 비교, 학기별 표</summary>
          {comparison}
        </details>
      )}
    </>
  )
}
