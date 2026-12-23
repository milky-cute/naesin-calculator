import { resolveBasis } from '../../lib/college/basis'
import { compareTrack, myNineGrade } from '../../lib/college/compare'
import { parseCut, parseInteger } from '../../lib/storage'
import { TRACK_TYPES, type CollegeEntry, type CustomTrack, type TrackType } from '../../lib/types'
import { NumberField } from '../NumberField'
import type { CollegeProps } from './CollegeSection'
import { ComparisonText, MyGrade } from './TrackRow'

const parseYear = (text: string) => parseInteger(text, 2000)

interface Props extends CollegeProps {
  entry: CollegeEntry
  canAdd: boolean
}

export function CustomTracks({ entry, data, canAdd, dispatch, confirm }: Props) {
  const { universityId, custom } = entry
  const basis = resolveBasis(data.courses, data.college.basis)
  const mine = myNineGrade(data.courses, null, basis)

  const remove = (track: CustomTrack) =>
    confirm({
      title: '직접 입력한 전형을 지울까요?',
      body: `${track.name || '이름 없는 전형'}의 입력값을 지워요.`,
      confirmLabel: '지우기',
      onConfirm: () => dispatch({ type: 'removeCustomTrack', universityId, id: track.id }),
    })

  return (
    <>
      <ul className="tracks">
        {custom.map(track => {
          const update = (patch: Partial<Omit<CustomTrack, 'id'>>) =>
            dispatch({ type: 'updateCustomTrack', universityId, id: track.id, patch })
          return (
            <li key={track.id} className="track">
              <h4>
                {track.name || '이름 없는 전형'} <small className="mine">내가 입력함</small>
              </h4>
              <div className="custom-fields">
                <label className="field">
                  <span>모집단위</span>
                  <input type="text" value={track.unit} onChange={e => update({ unit: e.target.value })} />
                </label>
                <label className="field">
                  <span>전형명</span>
                  <input type="text" value={track.name} onChange={e => update({ name: e.target.value })} />
                </label>
                <label className="field">
                  <span>유형</span>
                  <select value={track.type} onChange={e => update({ type: e.target.value as TrackType })}>
                    {TRACK_TYPES.map(type => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <NumberField label="50% 컷 (9등급제)" decimal nullable value={track.cut50} parse={parseCut} onCommit={cut50 => update({ cut50 })} />
                <NumberField label="70% 컷 (9등급제)" decimal nullable value={track.cut70} parse={parseCut} onCommit={cut70 => update({ cut70 })} />
                <NumberField label="입결 학년도" nullable value={track.resultYear} parse={parseYear} onCommit={resultYear => update({ resultYear })} />
                <label className="field memo">
                  <span>수능 최저 메모</span>
                  <input type="text" value={track.minimumMemo} onChange={e => update({ minimumMemo: e.target.value })} />
                  <small>메모로만 보관하고 충족 여부는 계산하지 않아요.</small>
                </label>
              </div>
              <dl className="facts">
                <div>
                  <dt>내 환산값 (전 과목)</dt>
                  <dd>
                    <MyGrade mine={mine} />
                  </dd>
                </div>
                <div>
                  <dt>비교</dt>
                  <dd>
                    <ComparisonText
                      comparison={compareTrack({ type: track.type, cut70: track.cut70, average: null, basis, mine })}
                      noResult="70% 컷을 넣으면 비교해요"
                    />
                  </dd>
                </div>
              </dl>
              <button type="button" className="remove" onClick={() => remove(track)}>
                이 전형 지우기
              </button>
            </li>
          )
        })}
      </ul>
      {canAdd && (
        <button type="button" className="add" onClick={() => dispatch({ type: 'addCustomTrack', universityId })}>
          전형 직접 입력
        </button>
      )}
    </>
  )
}
