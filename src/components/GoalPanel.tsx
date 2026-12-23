import type { Dispatch } from 'react'
import { formatAverage } from '../lib/format'
import { solveGoal } from '../lib/goal'
import { parseInteger, parseTarget } from '../lib/storage'
import type { AppData } from '../lib/types'
import type { Action } from '../state'
import { Info } from './Info'
import { NumberField } from './NumberField'

const parseCredits = (text: string) => parseInteger(text, 0)

function Result({ result }: Pick<ReturnType<typeof solveGoal>, 'result'>) {
  if (result === null) return <p className="empty">목표 평균을 넣으면 남은 학점에서 받아야 할 평균을 계산해요.</p>
  switch (result.kind) {
    case 'noRemaining':
      return <p className="answer word">남은 학점이 없어요</p>
    case 'impossible':
      return (
        <>
          <p className="answer word">달성 불가</p>
          <p>남은 학점을 모두 1등급으로 받아도 목표에 닿지 않아요.</p>
        </>
      )
    case 'secured':
      return (
        <>
          <p className="answer word">이미 확보</p>
          <p>남은 학점을 모두 5등급으로 받아도 목표를 지켜요.</p>
        </>
      )
    case 'ok':
      return (
        <>
          <p className="answer">{formatAverage(result.value)}</p>
          <p>남은 학점에서 받아야 하는 평균 등급이에요.</p>
        </>
      )
  }
}

export function GoalPanel({ data, dispatch }: { data: AppData; dispatch: Dispatch<Action> }) {
  const { courses, goal } = data
  const { early, third, thirdMissing, result } = solveGoal(courses, goal)
  return (
    <section className="goal" aria-labelledby="goal-title">
      <div className="head start">
        <h2 id="goal-title">목표 평균</h2>
        <Info label="목표 평균">
          <p className="popover-title">목표 평균</p>
          <p>전 과목 평균이 목표에 닿으려면 남은 학점에서 받아야 하는 평균 등급을 계산해요.</p>
          <p>1·2학년 남은 학점은 성적 탭에서 아직 등급을 넣지 않은 과목의 학점 합이에요.</p>
          <p>3학년 예상 학점에는 3학년 전체 학점을 적되, 등급이 나오지 않는 과목은 빼 주세요.</p>
        </Info>
      </div>
      <div className="goal-inputs">
        <NumberField
          label="목표 평균"
          hint="1부터 5 사이"
          decimal
          nullable
          value={goal.target}
          parse={parseTarget}
          onCommit={target => dispatch({ type: 'setGoal', patch: { target } })}
        />
        <NumberField
          label="3학년 예상 학점"
          hint="등급 없는 과목은 빼고"
          nullable
          value={goal.thirdYearCredits}
          parse={parseCredits}
          onCommit={thirdYearCredits => dispatch({ type: 'setGoal', patch: { thirdYearCredits } })}
        />
      </div>
      <div className="goal-result" aria-live="polite">
        <Result result={result} />
        <dl>
          <div>
            <dt>1·2학년 남은 학점</dt>
            <dd>{early}</dd>
          </div>
          <div>
            <dt>3학년 남은 학점</dt>
            <dd>{third}</dd>
          </div>
        </dl>
        {thirdMissing && <p className="missing">3학년이 빠진 계산</p>}
      </div>
    </section>
  )
}
