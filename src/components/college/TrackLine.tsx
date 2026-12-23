import type { Item } from '../../lib/college/list'
import { viewItem } from '../../lib/college/view'
import { formatAverage } from '../../lib/format'
import type { AppData } from '../../lib/types'
import { Badge } from './Badge'

interface Props {
  item: Item
  data: AppData
  starred: boolean
  /** 대학 이름을 함께 보여준다. 대학별로 묶이지 않은 곳에서 쓴다 */
  withUniversity?: boolean
  selected?: boolean
  onStar(): void
  onOpen(): void
}

export function TrackLine({ item, data, starred, withUniversity = false, selected = false, onStar, onOpen }: Props) {
  const view = viewItem(item, data)
  const name = `${view.shortUniversity} ${view.title}`
  return (
    <li className={selected ? 'line-item selected' : 'line-item'} data-item={item.id}>
      <button type="button" className="star" aria-pressed={starred} aria-label={`${name} 관심 전형`} onClick={onStar}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 1.8l2.5 5.3 5.8.8-4.2 4 1 5.8-5.1-2.8-5.1 2.8 1-5.8-4.2-4 5.8-.8z" />
        </svg>
      </button>
      <button type="button" className="open" aria-haspopup="dialog" onClick={onOpen}>
        <span className="line-name">
          <b>{withUniversity ? name : view.title}</b>{' '}
          <small>
            {view.type}
            {view.detailUnit && `, ${view.detailUnit}`}
          </small>
          {view.isCustom && <small className="mine"> 내가 입력함</small>}
        </span>{' '}
        <span className="line-cut">
          <small>{view.cut.label}</small> {formatAverage(view.cut.value)}
        </span>{' '}
        <span className="line-verdict">
          <Badge label={view.verdict} />
        </span>{' '}
        <span className="line-minimum">
          <Badge label={view.minimum} />
        </span>
      </button>
    </li>
  )
}
