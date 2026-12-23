import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type Dispatch } from 'react'
import { NINE_TABLE_MIN } from '../../lib/nineGrade'
import { COMFORTABLE_MAX, SIMILAR_MAX } from '../../lib/college/criteria'
import { admissions, type Track } from '../../lib/college/data'
import type { Item } from '../../lib/college/list'
import { evaluateMinimum } from '../../lib/college/minimum'
import { viewItem, type TrackView } from '../../lib/college/view'
import { formatAverage, formatDiff } from '../../lib/format'
import type { AppData } from '../../lib/types'
import type { Action } from '../../state'
import type { Confirmation } from '../ConfirmDialog'
import { Badge } from './Badge'
import { CustomFields } from './CustomFields'
import { Scale } from './Scale'

const wide = matchMedia('(min-width: 48rem)')
const watchWide = (onChange: () => void) => {
  wide.addEventListener('change', onChange)
  return () => wide.removeEventListener('change', onChange)
}

interface Props {
  item: Item
  data: AppData
  dispatch: Dispatch<Action>
  confirm(confirmation: Confirmation): void
  onClose(): void
}

/** 노트북에서는 목록 옆에, 핸드폰에서는 목록을 덮고 아래에서 열린다 */
export function DetailPanel({ item, data, dispatch, confirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const isWide = useSyncExternalStore(watchWide, () => wide.matches)
  const view = viewItem(item, data)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (isWide) dialog?.show()
    else dialog?.showModal()
    return () => dialog?.close()
  }, [isWide])

  useEffect(() => {
    title.current?.focus()
    ref.current?.scrollTo(0, 0)
  }, [item.id])

  // 뒤를 막지 않는 창은 브라우저가 Esc로 닫아 주지 않는다
  useEffect(() => {
    if (!isWide) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return
      if (document.querySelector('dialog:modal, :popover-open')) return
      onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isWide, onClose])

  return (
    <dialog
      ref={ref}
      className="detail"
      aria-labelledby="detail-title"
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}
      onClose={() => {
        // 화면 폭이 바뀌어 다시 연 것이 아니라 브라우저가 닫았을 때
        if (!ref.current?.open) onClose()
      }}
      onClick={e => {
        if (!isWide && e.target === ref.current) onClose()
      }}
    >
      <div className="detail-body" data-detail={item.id}>
        <div className="head">
          <div>
            <small>{subtitle(item, view)}</small>
            <h2 id="detail-title" ref={title} tabIndex={-1}>
              {view.title}
            </h2>
          </div>
          <button type="button" className="text" onClick={onClose}>
            닫기
          </button>
        </div>
        <Scale view={view} />
        <p className="verdict-line">
          <Badge label={view.verdict} />
        </p>
        <Why view={view} isWholeAverage={item.kind === 'custom' || !item.track.subjects?.groups} />
        {item.kind === 'track' ? (
          <>
            {item.track.subjects?.computable === false && <p className="caution">내 환산값의 과목이 실제 반영 방식과 달라요</p>}
            <TrackFacts track={item.track} view={view} exam={data.college.exam} />
          </>
        ) : (
          <CustomFields universityId={item.universityId} track={item.custom} dispatch={dispatch} confirm={confirm} onRemoved={onClose} />
        )}
      </div>
    </dialog>
  )
}

function subtitle(item: Item, view: TrackView): string {
  if (item.kind === 'custom') return [view.university, item.custom.unit, item.type, '내가 입력함'].filter(Boolean).join(', ')
  const { unit, campus, recruits } = item.track
  return [`${view.university} ${unit}`, campus && `${campus}캠퍼스`, item.type, recruits !== null && `${recruits}명`].filter(Boolean).join(', ')
}

/** 판정한 이유나 판정하지 않은 이유 */
function Why({ view, isWholeAverage }: { view: TrackView; isWholeAverage: boolean }) {
  const { comparison, mine } = view
  const lines: string[] = []
  if (comparison.kind === 'judged') {
    const { d } = comparison
    lines.push(
      d === 0 ? '내 환산값이 70% 컷과 같아요.' : `내 환산값이 70% 컷보다 ${formatAverage(Math.abs(d))} ${d > 0 ? '커요. 컷보다 낮은' : '작아요. 컷보다 높은'} 성적이에요.`,
      `차이 ${formatDiff(COMFORTABLE_MAX)} 이하 여유, ${formatDiff(SIMILAR_MAX)} 이하 비슷, 그보다 크면 부족. 이 앱이 임의로 정한 참고 기준이에요.`,
    )
  } else if (comparison.why === 'holistic') lines.push('서류와 면접의 영향이 커서 판정하지 않아요.')
  else if (comparison.why === 'averageOnly') lines.push('입결이 평균만 공개돼 판정하지 않아요.')
  else if (comparison.why === 'noResult') lines.push(view.isCustom ? '70% 컷을 넣으면 비교해요.' : '입결을 확인하지 못했어요.')
  else if (comparison.why === 'belowTable')
    lines.push(`평균 기준 환산표는 ${formatAverage(NINE_TABLE_MIN)}부터라 이 컷과 비교할 수 없어요. 석차를 넣거나 석차 기준으로 바꾸면 비교할 수 있어요.`)

  if (mine.kind === 'noGrades') lines.push('반영 교과의 성적을 넣으면 내 환산값이 나와요.')
  if (mine.kind === 'noRanks') lines.push('반영 교과에 석차와 수강자 수를 넣은 과목이 없어요.')
  if (mine.kind === 'outOfRange')
    lines.push('5등급 평균이 3.00을 넘어 평균 기준으로는 환산할 수 없어요. 석차를 넣거나 석차 기준으로 바꾸면 비교할 수 있어요.')
  if (mine.kind === 'ok') {
    const from = isWholeAverage ? '전 과목' : '반영 교과'
    lines.push(`내 환산값은 ${from}${mine.excluded > 0 ? ` 중 석차가 없는 ${mine.excluded}과목을 빼고` : '으로'} 구했어요.`.replace('교과으로', '교과로'))
  }

  return (
    <div className="why">
      {lines.map(line => (
        <p key={line}>{line}</p>
      ))}
    </div>
  )
}

function SourceLink({ id, page }: { id: string; page: number | null }) {
  const source = admissions.sources[id]
  return (
    <p>
      <a href={source.url} target="_blank" rel="noreferrer">
        {source.title}
      </a>
      <small>
        {source.publisher}, {source.academicYear}학년도, {page !== null && `PDF ${page}쪽, `}
        {source.checkedAt} 확인
      </small>
    </p>
  )
}

function TrackFacts({ track, view, exam }: { track: Track; view: TrackView; exam: AppData['college']['exam'] }) {
  const { minimum, subjects, result } = track
  const evaluated = evaluateMinimum(minimum, exam)
  const notes = [...track.notes, ...(subjects?.notes ?? []), ...minimum.notes, ...(result?.notes ?? [])]
  return (
    <dl className="track-detail">
      <div>
        <dt>수능 최저</dt>
        <dd>
          <Badge label={view.minimum} />
          {evaluated.kind === 'unmet' && <small>{evaluated.reasons.join(', ')}</small>}
          {evaluated.kind === 'needInput' && <small>예상 등급이 필요한 영역: {evaluated.areas.join(', ')}</small>}
          {minimum.text !== null && (
            <p>
              {minimum.text} {minimum.page !== null && <small>PDF {minimum.page}쪽</small>}
            </p>
          )}
        </dd>
      </div>
      <div>
        <dt>전형요소</dt>
        <dd>{track.elements ?? '확인 필요'}</dd>
      </div>
      <div>
        <dt>반영 교과</dt>
        <dd>{subjects?.text ?? '서류를 종합해서 평가해 정해진 반영 교과가 없어요.'}</dd>
      </div>
      {result && (
        <div>
          <dt>입결</dt>
          <dd>
            {result.academicYear}학년도 {result.gradeScale}등급제, {result.track}, {result.unit}
            <small>{result.basis}</small>
          </dd>
        </div>
      )}
      {notes.length > 0 && (
        <div>
          <dt>주의할 점</dt>
          <dd>
            <ul>
              {notes.map(note => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </dd>
        </div>
      )}
      <div>
        <dt>출처</dt>
        <dd>
          {track.sourceId === null ? <p>2028학년도 원문 확인 필요</p> : <SourceLink id={track.sourceId} page={track.page} />}
          {result && <SourceLink id={result.sourceId} page={result.page} />}
        </dd>
      </div>
    </dl>
  )
}
