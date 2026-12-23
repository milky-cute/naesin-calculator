import type { Dispatch } from 'react'
import { EXAM_AREAS, type College } from '../../lib/types'
import type { Action } from '../../state'

export function ExamGrades({ exam, dispatch }: { exam: College['exam']; dispatch: Dispatch<Action> }) {
  return (
    <fieldset className="exam">
      <legend>수능 예상 등급</legend>
      {EXAM_AREAS.map(area => (
        <label key={area} className="field">
          <span>{area}</span>
          <select
            value={exam[area] ?? ''}
            onChange={e => dispatch({ type: 'setExam', area, grade: e.target.value === '' ? null : Number(e.target.value) })}
          >
            <option value="">–</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      ))}
    </fieldset>
  )
}
