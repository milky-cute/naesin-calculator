import { useState, type Dispatch } from 'react'
import { overallNine, resolveBasis } from '../../lib/college/basis'
import { EXAM_AREAS, type AppData, type College } from '../../lib/types'
import type { Action } from '../../state'
import { ExamGrades } from './ExamGrades'

const BASES: [College['basis'], string][] = [
  ['auto', '자동'],
  ['rank', '석차'],
  ['average', '평균'],
]

/** 비교에 쓰는 조건 한 줄. 빠진 정보는 여기서 한 번만 알린다 */
export function Condition({ data, dispatch }: { data: AppData; dispatch: Dispatch<Action> }) {
  const [editing, setEditing] = useState(false)
  const { basis: setting, exam } = data.college
  const basis = resolveBasis(data.courses, setting)
  const nine = overallNine(data.courses, basis)
  const blank = EXAM_AREAS.filter(area => exam[area] === null).length
  const examText = blank === 0 ? '입력됨' : blank === EXAM_AREAS.length ? '입력 전' : `${blank}개 비어 있음`

  return (
    <>
      <div className="condition">
        <p>
          {basis === 'rank' ? '석차' : '평균'} 기준 · 수능 예상 {examText}
        </p>
        <button type="button" className="text" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          {editing ? '접기' : '수정'}
        </button>
      </div>
      {nine.total === 0 && <p className="hint">성적 탭에서 등급을 넣으면 입결과 비교해요.</p>}
      {basis === 'rank' && nine.total > 0 && nine.used === 0 && (
        <p className="hint">석차를 넣은 과목이 없어요. 석차를 넣거나 평균 기준으로 바꿔 주세요.</p>
      )}
      {nine.outOfRange && (
        <p className="hint">평균이 3.00을 넘어 평균 기준으로는 비교할 수 없어요. 석차를 넣거나 석차 기준으로 바꾸면 비교할 수 있어요.</p>
      )}
      {editing && (
        <div className="condition-edit">
          <ExamGrades exam={exam} dispatch={dispatch} />
          <fieldset className="basis">
            <legend>9등급 환산 기준</legend>
            <div className="segmented">
              {BASES.map(([value, label]) => (
                <button key={value} type="button" aria-pressed={setting === value} onClick={() => dispatch({ type: 'setBasis', basis: value })}>
                  {label}
                </button>
              ))}
            </div>
            <small>
              {basis === 'rank' ? `석차 ${nine.used}/${nine.total}과목으로 환산해요.` : '전 과목 평균을 환산표에 넣어요.'} 자동은 석차를
              넣은 과목이 있으면 석차로 계산해요.
            </small>
          </fieldset>
        </div>
      )}
    </>
  )
}
