import { useEffect, useRef, useState, type Dispatch, type ReactNode } from 'react'
import { COMFORTABLE_MAX, SIMILAR_MAX } from '../../lib/college/criteria'
import { tracksOf } from '../../lib/college/data'
import { buildList, findItem, type Filter, type Group, type Item } from '../../lib/college/list'
import { unitOf } from '../../lib/college/view'
import { formatDiff } from '../../lib/format'
import { TRACK_TYPES, type AppData } from '../../lib/types'
import type { Action } from '../../state'
import type { Confirmation } from '../ConfirmDialog'
import { Info } from '../Info'
import { Condition } from './Condition'
import { DetailPanel } from './DetailPanel'
import { Reorder } from './Reorder'
import { TrackLine } from './TrackLine'
import { UniversitySearch } from './UniversitySearch'

const FILTERS: Filter[] = ['전체', ...TRACK_TYPES]

interface Props {
  data: AppData
  dispatch: Dispatch<Action>
  confirm(confirmation: Confirmation): void
  /** 주소가 가리키는 전형. 내 목록에 없으면 상세 창을 열지 않는다 */
  detail: string | null
  onOpen(id: string): void
  onClose(): void
}

export function CollegeTab({ data, dispatch, confirm, detail, onOpen, onClose }: Props) {
  const { college } = data
  const [filter, setFilter] = useState<Filter>('전체')
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)

  const { starred, groups } = buildList(college, filter)
  const open = detail === null ? undefined : findItem(college, detail)
  const isEmpty = college.list.length === 0

  /** 줄이 다른 묶음으로 옮겨 가거나 창이 닫힌 뒤에도 키보드가 같은 전형에 머물게 한다 */
  const focusLine = (id: string, part: 'star' | 'open') =>
    setTimeout(() => {
      const line = root.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"] .${part}`)
      const target = line ?? addButton.current
      target?.focus()
    })

  const openId = open?.id ?? null
  const lastOpen = useRef(openId)
  useEffect(() => {
    const closed = lastOpen.current
    lastOpen.current = openId
    // 편집 중에는 전형 줄이 없다. 초점은 누른 단추나 Reorder가 정한 곳에 둔다
    if (closed !== null && openId === null && !editing) focusLine(closed, 'open')
  }, [openId, editing])

  // 목록에 없는 전형의 주소가 남아 있으면 나중에 그 대학을 넣을 때 창이 저절로 열린다
  useEffect(() => {
    if (detail !== null && openId === null) onClose()
  }, [detail, openId, onClose])

  const toggleEditing = () => {
    setEditing(!editing)
    if (open) onClose()
  }

  const line = (item: Item, isStarred: boolean) => (
    <TrackLine
      key={item.id}
      item={item}
      data={data}
      starred={isStarred}
      withUniversity={isStarred}
      selected={item.id === openId}
      onStar={() => {
        dispatch({ type: 'toggleStar', id: item.id })
        focusLine(item.id, 'star')
      }}
      onOpen={() => onOpen(item.id)}
    />
  )

  const addCustom = (universityId: string) => {
    const id = crypto.randomUUID()
    dispatch({ type: 'addCustomTrack', universityId, id })
    onOpen(id)
  }

  return (
    <div className={open ? 'with-detail' : undefined} ref={root}>
      <h2 className="visually-hidden">대학</h2>
      <Condition data={data} dispatch={dispatch} />
      <div className="tools">
        <div className="segmented" role="group" aria-label="전형 유형">
          {FILTERS.map(value => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {value}
            </button>
          ))}
        </div>
        <button type="button" className="text" disabled={isEmpty} aria-expanded={editing && !isEmpty} onClick={toggleEditing}>
          {editing && !isEmpty ? '편집 끝' : '편집'}
        </button>
        <button ref={addButton} type="button" className={adding ? undefined : 'primary'} aria-expanded={adding} onClick={() => setAdding(!adding)}>
          {adding ? '검색 닫기' : '+ 대학 추가'}
        </button>
      </div>
      {adding && (
        <UniversitySearch
          added={new Set(college.list.map(e => e.universityId))}
          onAdd={u => dispatch({ type: 'addUniversity', universityId: u.id })}
          onClose={() => {
            setAdding(false)
            addButton.current?.focus()
          }}
        />
      )}

      {isEmpty ? (
        <p className="empty">대학을 추가하면 입결과 수능 최저를 비교해요.</p>
      ) : editing ? (
        <Reorder
          list={college.list}
          dispatch={dispatch}
          confirm={confirm}
          onEmpty={() => {
            setEditing(false)
            addButton.current?.focus()
          }}
        />
      ) : (
        <>
          {starred.length > 0 && (
            <section className="group favorites" aria-label="관심 전형">
              <h3>관심 전형</h3>
              <ul>{starred.map(item => line(item, true))}</ul>
            </section>
          )}
          {groups.map(group => (
            <UniversityGroup key={group.entry.universityId} group={group} onAddCustom={addCustom}>
              {group.items.map(item => line(item, false))}
            </UniversityGroup>
          ))}
          {starred.length + groups.length === 0 && <p className="empty">이 유형의 전형이 없어요.</p>}
        </>
      )}

      <div className="disclaimer">
        <p>과거 9등급제 입결을 환산한 참고 자료예요. 지원 전 모집요강을 확인하세요.</p>
        <Info label="판정 기준">
          <p className="popover-title">여유, 비슷, 부족은 어떻게 정하나요?</p>
          <p>
            내 9등급 환산값에서 70% 컷을 뺀 차이가 {formatDiff(COMFORTABLE_MAX)} 이하면 여유, {formatDiff(SIMILAR_MAX)} 이하면 비슷, 그보다
            크면 부족이에요. 공식 기준이 아니라 이 앱이 임의로 정한 참고 기준이에요.
          </p>
          <p>종합전형과 과기원은 서류와 면접의 영향이 커서 판정하지 않고 "참고만"으로 표시해요.</p>
        </Info>
      </div>

      {open && <DetailPanel item={open} data={data} dispatch={dispatch} confirm={confirm} onClose={onClose} />}
    </div>
  )
}

interface GroupProps {
  group: Group
  onAddCustom(universityId: string): void
  children: ReactNode
}

function UniversityGroup({ group, onAddCustom, children }: GroupProps) {
  const { entry, university, items, hidden } = group
  const name = university?.name ?? '목록에서 찾을 수 없는 대학'
  const tracks = tracksOf(entry.universityId)
  const units = new Set(tracks.map(unitOf))
  const isUnresearched = university !== undefined && tracks.length === 0
  return (
    <section className="group" aria-label={name}>
      <h3>
        {name} <small>{units.size === 1 ? [...units][0] : university?.region}</small>
        {isUnresearched && (
          <button type="button" className="text" aria-label={`${name} 전형 직접 입력`} onClick={() => onAddCustom(entry.universityId)}>
            전형 직접 입력
          </button>
        )}
      </h3>
      {items.length > 0 && <ul>{children}</ul>}
      {items.length === 0 && hidden > 0 && <p>전형 {hidden}개가 모두 관심 전형에 있어요.</p>}
      {isUnresearched && entry.custom.length === 0 && (
        <p>
          조사한 자료가 없어요.{' '}
          <a href="https://www.adiga.kr/" target="_blank" rel="noreferrer">
            어디가
          </a>
          나{' '}
          <a href={university.admissionUrl ?? university.homepageUrl} target="_blank" rel="noreferrer">
            {university.admissionUrl ? '입학처' : '대학 홈페이지'}
          </a>
          에서 찾은 값을 직접 넣을 수 있어요.
        </p>
      )}
    </section>
  )
}
