import { useRef, useState } from 'react'

interface Props {
  label: string
  name?: string
  value: number | null
  /** 글자를 숫자로 바꾼다. 잘못된 글자면 null */
  parse(text: string): number | null
  /** 비울 수 있는 칸이면 빈 칸을 null로 넘긴다 */
  nullable?: boolean
  onCommit(value: number | null): void
  hint?: string
  decimal?: boolean
  placeholder?: string
}

/**
 * 입력 중인 글자를 따로 들고 있다가 올바른 값일 때만 넘긴다. 칸을 벗어나면 저장된 값으로 돌아간다.
 * 3.5를 치면 도중의 3이 먼저 저장되므로, 글자가 잘못된 값이 되면 칸에 들어올 때의 값으로 되돌린다.
 */
export function NumberField({ label, name, value, parse, nullable = false, onCommit, hint, decimal = false, placeholder }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const before = useRef(value)
  const empty = draft !== null && draft.trim() === ''
  const invalid = draft !== null && !(empty && nullable) && parse(draft) === null

  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="text"
        name={name}
        inputMode={decimal ? 'decimal' : 'numeric'}
        autoComplete="off"
        placeholder={placeholder}
        value={draft ?? value ?? ''}
        aria-invalid={invalid}
        onFocus={() => {
          before.current = value
        }}
        onChange={e => {
          const text = e.target.value
          setDraft(text)
          const cleared = nullable && text.trim() === ''
          const next = cleared ? null : (parse(text) ?? before.current)
          if (next !== value) onCommit(next)
        }}
        onBlur={() => setDraft(null)}
      />
      {hint && <small>{hint}</small>}
    </label>
  )
}
