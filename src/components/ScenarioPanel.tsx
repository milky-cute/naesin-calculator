import { useState, type Dispatch } from 'react'
import { SETS, type SetId } from '../lib/average'
import { formatAverage, formatDiff } from '../lib/format'
import { compareScenarios } from '../lib/scenario'
import { GRADES, SEMESTERS, type AppData, type Grade5, type ScenarioId } from '../lib/types'
import type { Action } from '../state'
import { Info } from './Info'
import { SemesterTabs } from './SemesterTabs'

const SCENARIOS: ScenarioId[] = ['A', 'B']

function Diff({ value }: { value: number | null }) {
  const text = formatDiff(value)
  if (value === null) return <>{text}</>
  const word = text === '0.00' ? '같음' : value < 0 ? '좋아짐' : '나빠짐'
  return (
    <>
      {text} <small className={word === '좋아짐' ? 'better' : undefined}>{word}</small>
    </>
  )
}

export function ScenarioPanel({ data, dispatch }: { data: AppData; dispatch: Dispatch<Action> }) {
  const [semester, setSemester] = useState(SEMESTERS[0])
  const choosable = data.courses.filter(c => c.grade !== 'none')
  const listed = choosable.filter(c => c.semester === semester)
  const changed = (s: ScenarioId) => choosable.filter(c => Object.hasOwn(data.scenarios[s], c.id)).length
  const comparison = compareScenarios(data.courses, data.scenarios)

  return (
    <section className="scenario" aria-labelledby="scenario-title">
      <div className="head start">
        <h2 id="scenario-title">A/B 예측</h2>
        <Info label="A/B 예측">
          <p className="popover-title">A/B 예측</p>
          <p>과목마다 A와 B에 다른 등급을 골라 평균을 비교해요. 원래 성적은 바뀌지 않아요.</p>
        </Info>
        <small>
          A {changed('A')}과목, B {changed('B')}과목 바꿈
        </small>
      </div>

      {/* 좁은 화면에서 display를 바꿔도 표로 읽히도록 role을 직접 쓴다 */}
      <table className="compare" role="table">
        <thead role="rowgroup">
          <tr role="row">
            {['평균', '현재', 'A', 'B', 'A−현재', 'B−현재', 'B−A'].map(h => (
              <th key={h} role="columnheader" scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {(Object.keys(SETS) as SetId[]).map(set => {
            const r = comparison[set]
            return (
              <tr key={set} role="row">
                <th role="rowheader" scope="row">
                  {SETS[set].label}
                </th>
                <td role="cell" data-label="현재">
                  {formatAverage(r.current)}
                </td>
                <td role="cell" data-label="A">
                  {formatAverage(r.a)}
                </td>
                <td role="cell" data-label="B">
                  {formatAverage(r.b)}
                </td>
                <td role="cell" data-label="A−현재">
                  <Diff value={r.aDiff} />
                </td>
                <td role="cell" data-label="B−현재">
                  <Diff value={r.bDiff} />
                </td>
                <td role="cell" data-label="B−A">
                  <Diff value={r.abDiff} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <SemesterTabs label="예측할 학기" value={semester} onChange={setSemester} />
      {listed.length === 0 ? (
        <p className="empty">이 학기에는 예측할 과목이 없어요. 성적 탭에서 과목을 추가해 주세요.</p>
      ) : (
        <table className="choices">
          <thead>
            <tr>
              <th scope="col">과목</th>
              <th scope="col">현재</th>
              <th scope="col">A</th>
              <th scope="col">B</th>
            </tr>
          </thead>
          <tbody>
            {listed.map(c => {
              const name = c.name || '이름 없는 과목'
              return (
                <tr key={c.id}>
                  <th scope="row">{name}</th>
                  <td>{c.grade ?? '미입력'}</td>
                  {SCENARIOS.map(s => (
                    <td key={s}>
                      <select
                        aria-label={`${name} 시나리오 ${s} 등급`}
                        value={data.scenarios[s][c.id] ?? ''}
                        onChange={e =>
                          dispatch({
                            type: 'setOverride',
                            scenario: s,
                            id: c.id,
                            grade: e.target.value === '' ? null : (Number(e.target.value) as Grade5),
                          })
                        }
                      >
                        <option value="">그대로</option>
                        {GRADES.map(g => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
