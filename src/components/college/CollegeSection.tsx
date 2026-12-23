import type { Dispatch } from 'react'
import { COMFORTABLE_MAX, SIMILAR_MAX } from '../../lib/college/criteria'
import { formatDiff } from '../../lib/format'
import type { AppData, College } from '../../lib/types'
import type { Action } from '../../state'
import type { Confirmation } from '../ConfirmDialog'
import { ExamGrades } from './ExamGrades'
import { UniversityItem } from './UniversityItem'
import { UniversitySearch } from './UniversitySearch'

const BASES: [College['basis'], string][] = [
  ['auto', '자동'],
  ['average', '평균 기준'],
  ['rank', '석차 기준'],
]

export interface CollegeProps {
  data: AppData
  dispatch: Dispatch<Action>
  confirm(confirmation: Confirmation): void
}

export function CollegeSection({ data, dispatch, confirm }: CollegeProps) {
  const { list, basis, exam } = data.college
  return (
    <section id="college" aria-labelledby="college-title">
      <h2 id="college-title">대학</h2>
      <p className="lead">과거 9등급제 입결을 환산해 비교한 참고 자료예요. 지원 전에 최종 모집요강을 확인하세요.</p>

      <div className="college-settings">
        <ExamGrades exam={exam} dispatch={dispatch} />
        <fieldset className="basis">
          <legend>내 9등급 환산 방법</legend>
          <div className="segmented">
            {BASES.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={basis === value} onClick={() => dispatch({ type: 'setBasis', basis: value })}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <UniversitySearch
        added={new Set(list.map(e => e.universityId))}
        onAdd={u => dispatch({ type: 'addUniversity', universityId: u.id })}
        onClose={() => {}}
      />

      {list.length === 0 ? (
        <p className="empty">대학을 검색해 추가하면 입결과 수능 최저를 비교해요.</p>
      ) : (
        <>
          <p className="lead criteria">
            여유, 비슷, 부족은 이 앱이 임의로 정한 참고 기준이에요. 내 환산값에서 70% 컷을 뺀 차이가 {formatDiff(COMFORTABLE_MAX)}{' '}
            이하면 여유, {formatDiff(SIMILAR_MAX)} 이하면 비슷, 그보다 크면 부족이에요.
          </p>
          <ol className="universities">
            {list.map((entry, i) => (
              <UniversityItem
                key={entry.universityId}
                entry={entry}
                data={data}
                isFirst={i === 0}
                isLast={i === list.length - 1}
                dispatch={dispatch}
                confirm={confirm}
              />
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
