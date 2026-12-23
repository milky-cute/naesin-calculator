import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { University } from '../../lib/college/data'
import { keepWhileComposing, searchUniversities } from '../../lib/college/search'

interface Props {
  added: ReadonlySet<string>
  onAdd(university: University): void
  onClose(): void
}

export function UniversitySearch({ added, onAdd, onClose }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<University[]>([])
  const [composing, setComposing] = useState(false)
  const [active, setActive] = useState(0)
  const [message, setMessage] = useState('')
  const optionId = (u: University) => `${id}-${u.id}`
  const notFound = query.trim() !== '' && results.length === 0 && !composing

  useEffect(() => input.current?.focus(), [])

  const change = (text: string, isComposing: boolean) => {
    setQuery(text)
    setComposing(isComposing)
    setResults(previous => keepWhileComposing(searchUniversities(text), previous, isComposing && text.trim() !== ''))
    setActive(0)
    setMessage('')
  }

  const choose = (university: University) => {
    if (added.has(university.id)) return setMessage(`이미 내 목록에 있어요: ${university.name}`)
    onAdd(university)
    change('', false)
    setMessage(`추가했어요: ${university.name}`)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // 한글을 조합하는 중의 키는 글자를 확정하는 데 쓰인다. 처리하면 같은 키가 두 번 먹는다.
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') {
      // 열려 있는 상세 창까지 함께 닫히지 않게 한다
      e.preventDefault()
      return query === '' ? onClose() : change('', false)
    }
    if (results.length === 0) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((active + (e.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(results[active])
    }
  }

  return (
    <div className="university-search">
      <label className="field">
        <span>대학 검색</span>
        <input
          ref={input}
          type="text"
          role="combobox"
          autoComplete="off"
          placeholder="이름, 줄임말, 초성"
          aria-autocomplete="list"
          aria-expanded={results.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={results.length > 0 ? optionId(results[active]) : undefined}
          value={query}
          onChange={e => change(e.target.value, (e.nativeEvent as InputEvent).isComposing)}
          onCompositionEnd={e => change(e.currentTarget.value, false)}
          onKeyDown={onKeyDown}
        />
      </label>
      <ul id={`${id}-list`} role="listbox" aria-label="검색 결과" hidden={results.length === 0}>
        {results.map((u, i) => (
          <li
            key={u.id}
            id={optionId(u)}
            role="option"
            aria-selected={i === active}
            // 누르는 동안 검색칸이 포커스를 잃지 않게 한다
            onMouseDown={e => e.preventDefault()}
            onClick={() => choose(u)}
          >
            <span>{u.name}</span>
            <small>{added.has(u.id) ? '추가됨' : u.region}</small>
          </li>
        ))}
      </ul>
      <p className="message" role="status">
        {notFound ? '찾는 대학이 없어요. 이름이나 초성을 확인해 주세요.' : message}
        {!composing && results.length > 0 && <span className="visually-hidden"> 검색 결과 {results.length}곳</span>}
      </p>
    </div>
  )
}
