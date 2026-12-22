import { useState } from 'react'

interface Props {
  label: string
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

/** 입력 중인 글자를 따로 들고 있다가 올바른 값일 때만 넘긴다. 칸을 벗어나면 저장된 값으로 돌아간다 */
export function NumberField({ label, value, parse, nullable = false, onCommit, hint, decimal = false, placeholder }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const empty = draft !== null && draft.trim() === ''
  const invalid = draft !== null && !(empty && nullable) && parse(draft) === null

  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="text"
        inputMode={decimal ? 'decimal' : 'numeric'}
        autoComplete="off"
        placeholder={placeholder}
        value={draft ?? value ?? ''}
        aria-invalid={invalid}
        onChange={e => {
          const text = e.target.value
          setDraft(text)
          const next = parse(text)
          const cleared = nullable && text.trim() === ''
          if ((next !== null || cleared) && next !== value) onCommit(next)
        }}
        onBlur={() => setDraft(null)}
      />
      {hint && <small>{hint}</small>}
    </label>
  )
}
