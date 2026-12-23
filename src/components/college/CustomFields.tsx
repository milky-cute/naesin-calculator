import type { Dispatch } from 'react'
import { parseCut, parseInteger } from '../../lib/storage'
import { TRACK_TYPES, type CustomTrack, type TrackType } from '../../lib/types'
import type { Action } from '../../state'
import type { Confirmation } from '../ConfirmDialog'
import { NumberField } from '../NumberField'

const parseYear = (text: string) => parseInteger(text, 2000)

interface Props {
  universityId: string
  track: CustomTrack
  dispatch: Dispatch<Action>
  confirm(confirmation: Confirmation): void
  onRemoved(): void
}

/** 직접 입력한 전형을 고치고 지우는 칸 */
export function CustomFields({ universityId, track, dispatch, confirm, onRemoved }: Props) {
  const update = (patch: Partial<Omit<CustomTrack, 'id'>>) =>
    dispatch({ type: 'updateCustomTrack', universityId, id: track.id, patch })

  const remove = () =>
    confirm({
      title: '직접 입력한 전형을 지울까요?',
      body: `${track.name || '이름 없는 전형'}의 입력값을 지워요.`,
      confirmLabel: '지우기',
      onConfirm: () => {
        dispatch({ type: 'removeCustomTrack', universityId, id: track.id })
        onRemoved()
      },
    })

  return (
    <>
      <div className="custom-fields">
        <label className="field">
          <span>전형명</span>
          <input type="text" value={track.name} onChange={e => update({ name: e.target.value })} />
        </label>
        <label className="field">
          <span>모집단위</span>
          <input type="text" value={track.unit} onChange={e => update({ unit: e.target.value })} />
        </label>
        <label className="field">
          <span>유형</span>
          <select value={track.type} onChange={e => update({ type: e.target.value as TrackType })}>
            {TRACK_TYPES.map(type => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <NumberField label="입결 학년도" nullable value={track.resultYear} parse={parseYear} onCommit={resultYear => update({ resultYear })} />
        <NumberField label="50% 컷 (9등급제)" decimal nullable value={track.cut50} parse={parseCut} onCommit={cut50 => update({ cut50 })} />
        <NumberField label="70% 컷 (9등급제)" decimal nullable value={track.cut70} parse={parseCut} onCommit={cut70 => update({ cut70 })} />
        <label className="field wide">
          <span>수능 최저 메모</span>
          <input type="text" value={track.minimumMemo} onChange={e => update({ minimumMemo: e.target.value })} />
          <small>메모로만 보관하고 충족 여부는 계산하지 않아요.</small>
        </label>
      </div>
      <button type="button" className="text danger remove" onClick={remove}>
        이 전형 지우기
      </button>
    </>
  )
}
