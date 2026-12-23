import { useEffect, useReducer, useState } from 'react'
import { BreakdownChart } from './components/BreakdownChart'
import { CollegeSection } from './components/college/CollegeSection'
import { ConfirmDialog, type Confirmation } from './components/ConfirmDialog'
import { CourseList } from './components/CourseList'
import { DataControls } from './components/DataControls'
import { GoalPanel } from './components/GoalPanel'
import { NineGradePanel } from './components/NineGradePanel'
import { ScenarioPanel } from './components/ScenarioPanel'
import { Summary } from './components/Summary'
import { ThemeToggle } from './components/ThemeToggle'
import { TrendChart } from './components/TrendChart'
import { createAutosave } from './lib/autosave'
import { createDefaultData } from './lib/defaults'
import { clearOwnKeys, COLLEGE_KEY, DATA_KEY, loadData } from './lib/storage'
import type { AppData } from './lib/types'
import { reducer } from './state'
import { useTheme } from './theme'

const SECTIONS = [
  ['summary', '요약'],
  ['input', '입력'],
  ['breakdown', '비교'],
  ['trend', '추이'],
  ['plan', '예측'],
  ['nine', '환산'],
  ['college', '대학'],
  ['data', '백업'],
] as const

interface Boot {
  data: AppData
  autosave: ReturnType<typeof createAutosave> | null
  /** 저장된 데이터를 읽지 못한 이유. 있으면 자동 저장을 멈춘다 */
  corrupt: string | null
  /** 대학 칸만 읽지 못한 이유. 성적은 저장하고 대학 칸은 그대로 둔다 */
  collegeCorrupt: string | null
}

function boot(): Boot {
  const fallback = createDefaultData()
  let storage: Storage
  try {
    storage = window.localStorage
  } catch {
    return { data: fallback, autosave: null, corrupt: null, collegeCorrupt: null }
  }
  const loaded = loadData(storage)
  switch (loaded.kind) {
    case 'ok':
      return {
        data: loaded.data,
        // 한 칸에 든 버전 2는 아직 저장하지 않은 것으로 보고, 첫 자동 저장이 두 칸으로 옮긴다
        autosave: createAutosave(storage, loaded.split ? loaded.data : null, { holdCollege: loaded.collegeCorrupt !== null }),
        corrupt: null,
        collegeCorrupt: loaded.collegeCorrupt,
      }
    case 'empty':
      return { data: fallback, autosave: createAutosave(storage, fallback), corrupt: null, collegeCorrupt: null }
    case 'corrupt':
      return { data: fallback, autosave: createAutosave(storage, null), corrupt: loaded.reason, collegeCorrupt: null }
    case 'unavailable':
      return { data: fallback, autosave: null, corrupt: null, collegeCorrupt: null }
  }
}

export function App() {
  const [{ data: initial, autosave, corrupt, collegeCorrupt }] = useState(boot)
  const [data, dispatch] = useReducer(reducer, initial)
  const [corruptReason, setCorruptReason] = useState(corrupt)
  const [collegeReason, setCollegeReason] = useState(collegeCorrupt)
  /** lost는 저장하지 못한 입력이 다른 탭에서 받은 값으로 바뀐 상태 */
  const [saveState, setSaveState] = useState<'ok' | 'failed' | 'lost'>(autosave === null ? 'failed' : 'ok')
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [theme, setTheme] = useTheme()

  useEffect(() => {
    if (!autosave || corruptReason !== null) return
    const result = autosave.save(data)
    if (result !== 'skipped') setSaveState(result === 'failed' ? 'failed' : 'ok')
  }, [autosave, corruptReason, data])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DATA_KEY && e.newValue !== null) {
        const grades = autosave?.receiveGrades(e.newValue)
        if (!grades) return
        dispatch({ type: 'replaceGrades', grades })
        setCorruptReason(null)
      } else if (e.key === COLLEGE_KEY) {
        const college = autosave?.receiveCollege(e.newValue)
        if (!college) return
        dispatch({ type: 'setCollege', college })
        setCollegeReason(null)
      } else return
      setSaveState(state => (state === 'failed' ? 'lost' : state))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [autosave])

  const replaceAll = (next: AppData) => {
    dispatch({ type: 'replace', data: next })
    setCorruptReason(null)
    setCollegeReason(null)
  }

  /** 두 칸이 모두 저장된 뒤에만 화면을 바꾼다. 저장소를 아예 쓸 수 없으면 이번 화면에서만 바꾼다 */
  const importData = (next: AppData): boolean => {
    if (autosave && !autosave.saveAll(next)) return false
    replaceAll(next)
    return true
  }

  const reset = () => {
    try {
      clearOwnKeys(window.localStorage)
    } catch {
      // 저장소가 막혀 있으면 지울 것도 없다. 화면만 처음으로 돌린다.
    }
    setTheme('system')
    const next = createDefaultData()
    if (autosave) setSaveState(autosave.saveAll(next) ? 'ok' : 'failed')
    replaceAll(next)
  }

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
            저장된 성적을 읽을 수 없어요. {corruptReason} 원래 값을 지우지 않으려고 자동 저장을 멈췄어요. {' '}
            <a href="#data">저장과 백업</a>에서 초기화하거나 백업 파일을 불러오면 다시 저장해요.
          </p>
        )}
        {collegeReason !== null && (
          <p className="notice" role="alert">
            저장된 대학 정보를 읽을 수 없어요. {collegeReason} 원래 값을 지우지 않으려고 대학 정보만 저장을 멈췄어요. 성적은 그대로
            저장돼요. 초기화하거나 백업 파일을 불러오면 다시 저장해요.
          </p>
        )}
        {saveState === 'lost' && (
          <p className="notice" role="alert">
            다른 탭에서 저장한 성적을 받았어요. 이 탭에서 저장하지 못했던 입력은 사라졌어요. 빠진 성적이 없는지 확인해 주세요.
          </p>
        )}
        {saveState === 'failed' && (
          <p className="notice" role="alert">
            저장되지 않습니다. 브라우저의 저장 공간이 막혔거나 가득 찼어요. 창을 닫으면 입력한 성적이 사라져요.
          </p>
        )}
        <Summary courses={data.courses} />
        <CourseList courses={data.courses} dispatch={dispatch} confirm={setConfirmation} />
        <BreakdownChart courses={data.courses} />
        <TrendChart courses={data.courses} />
        <section id="plan" aria-labelledby="plan-title">
          <h2 id="plan-title">예측·목표</h2>
          <ScenarioPanel data={data} dispatch={dispatch} />
          <GoalPanel data={data} dispatch={dispatch} />
        </section>
        <NineGradePanel courses={data.courses} />
        <CollegeSection data={data} dispatch={dispatch} confirm={setConfirmation} />
        <DataControls data={data} confirm={setConfirmation} onImport={importData} onReset={reset} />
      </main>
      <footer>
        글꼴 Pretendard는 SIL Open Font License 1.1을 따라요.{' '}
        <a href={`${import.meta.env.BASE_URL}pretendard-LICENSE.txt`}>라이선스 전문</a>
      </footer>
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
