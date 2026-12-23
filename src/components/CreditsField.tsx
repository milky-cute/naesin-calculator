import { useLayoutEffect, useRef, useState } from 'react'
import { creditsAfterEdit, parseCredits } from '../lib/creditsEdit'

interface Props {
  /** 과목 이름 */
  course: string
  value: number
  onCommit(credits: number): void
}

/** 평소에는 "4학점"이라고 적힌 칸이고, 누르면 그 자리에서 고친다 */
export function CreditsField({ course, value, onCommit }: Props) {
  const [edit, setEdit] = useState<{ opened: string; text: string } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  const editing = edit !== null

  useLayoutEffect(() => {
    if (editing) {
      input.current?.focus()
      input.current?.select()
    } else if (returnFocus.current) {
      returnFocus.current = false
      button.current?.focus()
    }
  }, [editing])

  const save = () => {
    if (!edit) return
    const next = creditsAfterEdit({ ...edit, current: value })
    if (next !== value) onCommit(next)
    setEdit(null)
  }

  if (!edit) {
    const open = () => setEdit({ opened: String(value), text: String(value) })
    return (
      <button ref={button} type="button" className="credits" aria-label={`${course} ${value}학점 고치기`} onClick={open}>
        <span>{value}학점</span>
      </button>
    )
  }
  return (
    <input
      ref={input}
      className="credits-input"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={`${course} 학점`}
      aria-invalid={parseCredits(edit.text) === null}
      value={edit.text}
      onChange={e => setEdit({ ...edit, text: e.target.value })}
      // 화면에서 사라지며 생기는 blur가 취소한 값을 저장하지 않게, 키로 끝낼 때는 그 자리에서 마무리한다
      onBlur={() => {
        if (!returnFocus.current) save()
      }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return
        e.preventDefault()
        returnFocus.current = true
        if (e.key === 'Enter') save()
        else setEdit(null)
      }}
    />
  )
}
