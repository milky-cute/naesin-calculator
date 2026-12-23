import { useId, useState, type KeyboardEvent } from 'react'
import type { University } from '../../lib/college/data'
import { searchUniversities } from '../../lib/college/search'

interface Props {
  added: ReadonlySet<string>
  onAdd(university: University): void
}

export function UniversitySearch({ added, onAdd }: Props) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [message, setMessage] = useState('')
  const results = searchUniversities(query)
  const optionId = (u: University) => `${id}-${u.id}`

  const change = (text: string) => {
    setQuery(text)
    setActive(0)
    setMessage('')
  }

  const choose = (university: University) => {
    if (added.has(university.id)) return setMessage(`이미 내 목록에 있어요: ${university.name}`)
    onAdd(university)
    change('')
    setMessage(`추가했어요: ${university.name}`)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // 한글을 조합하는 중의 키는 글자를 확정하는 데 쓰인다. 처리하면 같은 키가 두 번 먹는다.
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') return change('')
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
          type="text"
          role="combobox"
          autoComplete="off"
          placeholder="이름, 줄임말, 초성"
          aria-expanded={results.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={results.length > 0 ? optionId(results[active]) : undefined}
          value={query}
          onChange={e => change(e.target.value)}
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
        {query.trim() !== '' && results.length === 0 ? '찾는 대학이 없어요. 이름이나 초성을 확인해 주세요.' : message}
      </p>
    </div>
  )
}
