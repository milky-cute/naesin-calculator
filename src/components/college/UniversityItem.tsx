import { findUniversity, tracksOf } from '../../lib/college/data'
import type { CollegeEntry } from '../../lib/types'
import type { CollegeProps } from './CollegeSection'
import { CustomTracks } from './CustomTracks'
import { TrackRow } from './TrackRow'

interface Props extends CollegeProps {
  entry: CollegeEntry
  isFirst: boolean
  isLast: boolean
}

export function UniversityItem({ entry, data, isFirst, isLast, dispatch, confirm }: Props) {
  const { universityId, custom } = entry
  const university = findUniversity(universityId)
  const name = university?.name ?? '목록에서 찾을 수 없는 대학'
  const tracks = tracksOf(universityId)

  const move = (delta: -1 | 1) => dispatch({ type: 'moveUniversity', universityId, delta })
  const remove = () => {
    const onConfirm = () => dispatch({ type: 'removeUniversity', universityId })
    if (custom.length === 0) return onConfirm()
    confirm({
      title: '목록에서 뺄까요?',
      body: `${name}에 직접 입력한 전형 ${custom.length}개도 함께 지워요.`,
      confirmLabel: '빼기',
      onConfirm,
    })
  }

  return (
    <li className="university">
      <header>
        <h3>
          {name} {university && <small>{university.region}</small>}
        </h3>
        <div className="university-actions">
          <button type="button" disabled={isFirst} aria-label={`${name} 위로`} onClick={() => move(-1)}>
            위로
          </button>
          <button type="button" disabled={isLast} aria-label={`${name} 아래로`} onClick={() => move(1)}>
            아래로
          </button>
          <button type="button" aria-label={`${name} 빼기`} onClick={remove}>
            빼기
          </button>
        </div>
      </header>

      {tracks.length > 0 && (
        <ul className="tracks">
          {tracks.map(track => (
            <TrackRow key={track.id} track={track} data={data} />
          ))}
        </ul>
      )}
      {university && tracks.length === 0 && (
        <p>
          아직 조사하지 않은 대학이에요.{' '}
          <a href="https://www.adiga.kr/" target="_blank" rel="noreferrer">
            어디가
          </a>{' '}
          또는{' '}
          <a href={university.admissionUrl ?? university.homepageUrl} target="_blank" rel="noreferrer">
            {university.admissionUrl ? '입학처' : '대학 홈페이지'}
          </a>
          에서 찾은 값을 직접 넣을 수 있어요.
        </p>
      )}
      {(custom.length > 0 || (university && tracks.length === 0)) && (
        <CustomTracks entry={entry} data={data} canAdd={tracks.length === 0} dispatch={dispatch} confirm={confirm} />
      )}
    </li>
  )
}
