import { useRef, type Dispatch } from 'react'
import { findUniversity } from '../../lib/college/data'
import type { College, CollegeEntry } from '../../lib/types'
import type { Action } from '../../state'
import type { Confirmation } from '../ConfirmDialog'

interface Props {
  list: College['list']
  dispatch: Dispatch<Action>
  confirm(confirmation: Confirmation): void
  /** 마지막 대학까지 빼서 초점을 둘 곳이 없을 때 */
  onEmpty(): void
}

/** 편집을 누르면 나오는 목록. 순서를 바꾸고 뺀다 */
export function Reorder({ list, dispatch, confirm, onEmpty }: Props) {
  const root = useRef<HTMLOListElement>(null)

  /** 누른 단추가 사라지거나 눌리지 않게 되면 키보드가 갈 곳을 정한다 */
  const focusLater = (index: number, actions: string[]) =>
    setTimeout(() => {
      const row = root.current?.children[index]
      if (!row) return onEmpty()
      for (const action of actions) {
        const button = row.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)
        if (button && !button.disabled) return button.focus()
      }
    })

  const move = (index: number, delta: -1 | 1) => {
    dispatch({ type: 'moveUniversity', universityId: list[index].universityId, delta })
    focusLater(index + delta, delta === -1 ? ['up', 'down'] : ['down', 'up'])
  }

  const remove = ({ universityId, custom }: CollegeEntry, index: number, name: string) => {
    const onConfirm = () => {
      dispatch({ type: 'removeUniversity', universityId })
      focusLater(Math.min(index, list.length - 2), ['remove'])
    }
    if (custom.length === 0) return onConfirm()
    confirm({
      title: '목록에서 뺄까요?',
      body: `${name}에 직접 입력한 전형 ${custom.length}개도 함께 지워요.`,
      confirmLabel: '빼기',
      onConfirm,
    })
  }

  return (
    <ol className="reorder" ref={root} aria-label="내 대학 순서">
      {list.map((entry, i) => {
        const name = findUniversity(entry.universityId)?.name ?? '목록에서 찾을 수 없는 대학'
        return (
          <li key={entry.universityId}>
            <b>{name}</b>
            <div>
              <button type="button" className="text" data-action="up" disabled={i === 0} aria-label={`${name} 위로`} onClick={() => move(i, -1)}>
                위로
              </button>
              <button
                type="button"
                className="text"
                data-action="down"
                disabled={i === list.length - 1}
                aria-label={`${name} 아래로`}
                onClick={() => move(i, 1)}
              >
                아래로
              </button>
              <button type="button" className="text danger" data-action="remove" aria-label={`${name} 빼기`} onClick={() => remove(entry, i, name)}>
                빼기
              </button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
