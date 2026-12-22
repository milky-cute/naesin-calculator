import { useEffect, useReducer, useState } from 'react'
import { ConfirmDialog, type Confirmation } from './components/ConfirmDialog'
import { CourseList } from './components/CourseList'
import { GoalPanel } from './components/GoalPanel'
import { NineGradePanel } from './components/NineGradePanel'
import { ScenarioPanel } from './components/ScenarioPanel'
import { Summary } from './components/Summary'
import { ThemeToggle } from './components/ThemeToggle'
import { TrendChart } from './components/TrendChart'
import { createAutosave } from './lib/autosave'
import { createDefaultData } from './lib/defaults'
import { DATA_KEY, loadData } from './lib/storage'
import type { AppData } from './lib/types'
import { reducer } from './state'
import { useTheme } from './theme'

const SECTIONS = [
  ['summary', '요약'],
  ['input', '입력'],
  ['trend', '추이'],
  ['plan', '예측·목표'],
  ['nine', '환산'],
] as const

interface Boot {
  data: AppData
  autosave: ReturnType<typeof createAutosave> | null
  /** 저장된 데이터를 읽지 못한 이유. 있으면 자동 저장을 멈춘다 */
  corrupt: string | null
}

function boot(): Boot {
  const fallback = createDefaultData()
  let storage: Storage
  try {
    storage = window.localStorage
  } catch {
    return { data: fallback, autosave: null, corrupt: null }
  }
  const loaded = loadData(storage)
  switch (loaded.kind) {
    case 'ok':
      return { data: loaded.data, autosave: createAutosave(storage, loaded.data), corrupt: null }
    case 'empty':
      return { data: fallback, autosave: createAutosave(storage, fallback), corrupt: null }
    case 'corrupt':
      return { data: fallback, autosave: createAutosave(storage, null), corrupt: loaded.reason }
    case 'unavailable':
      return { data: fallback, autosave: null, corrupt: null }
  }
}

export function App() {
  const [{ data: initial, autosave, corrupt }] = useState(boot)
  const [data, dispatch] = useReducer(reducer, initial)
  const [corruptReason, setCorruptReason] = useState(corrupt)
  const [saveFailed, setSaveFailed] = useState(autosave === null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [theme, setTheme] = useTheme()

  useEffect(() => {
    if (!autosave || corruptReason !== null) return
    const result = autosave.save(data)
    if (result !== 'skipped') setSaveFailed(result === 'failed')
  }, [autosave, corruptReason, data])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DATA_KEY || e.newValue === null) return
      const received = autosave?.receive(e.newValue)
      if (!received) return
      dispatch({ type: 'replace', data: received })
      setCorruptReason(null)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [autosave])

  return (
    <>
      <header className="top">
        <h1>내신 계산기</h1>
        <ThemeToggle theme={theme} onChange={setTheme} />
      </header>
      <nav className="sections" aria-label="구역 이동">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>
      <main>
        {corruptReason !== null && (
          <p className="notice" role="alert">
            저장된 성적을 읽을 수 없어요. {corruptReason} 원래 값을 지우지 않으려고 자동 저장을 멈췄어요. 초기화하거나 백업 파일을
            불러오면 다시 저장해요.
          </p>
        )}
        {saveFailed && (
          <p className="notice" role="alert">
            저장되지 않습니다. 브라우저의 저장 공간이 막혔거나 가득 찼어요. 창을 닫으면 입력한 성적이 사라져요.
          </p>
        )}
        <Summary courses={data.courses} />
        <CourseList courses={data.courses} dispatch={dispatch} confirm={setConfirmation} />
        <TrendChart courses={data.courses} />
        <section id="plan" aria-labelledby="plan-title">
          <h2 id="plan-title">예측·목표</h2>
          <ScenarioPanel data={data} dispatch={dispatch} />
          <GoalPanel data={data} dispatch={dispatch} />
        </section>
        <NineGradePanel courses={data.courses} />
      </main>
      <ConfirmDialog
        open={confirmation !== null}
        title={confirmation?.title ?? ''}
        body={confirmation?.body ?? ''}
        confirmLabel={confirmation?.confirmLabel ?? ''}
        onConfirm={() => {
          confirmation?.onConfirm()
          setConfirmation(null)
        }}
        onCancel={() => setConfirmation(null)}
      />
    </>
  )
}
