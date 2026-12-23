import { useEffect, useReducer, useRef, useState } from 'react'
import { CollegeTab } from './components/college/CollegeTab'
import { ConfirmDialog, type Confirmation } from './components/ConfirmDialog'
import { CourseList } from './components/CourseList'
import { GoalPanel } from './components/GoalPanel'
import { Home } from './components/Home'
import { ScenarioPanel } from './components/ScenarioPanel'
import { SettingsDialog } from './components/SettingsDialog'
import { Summary } from './components/Summary'
import { TopBar } from './components/TopBar'
import { createAutosave } from './lib/autosave'
import { createDefaultData } from './lib/defaults'
import { clearOwnKeys, COLLEGE_KEY, DATA_KEY, loadData } from './lib/storage'
import type { AppData } from './lib/types'
import { reducer } from './state'
import { useTheme } from './theme'
import { useRoute } from './useRoute'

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
      return {
        data: loaded.data,
        // 다른 탭의 성적을 받아 저장이 다시 시작돼도 멀쩡한 대학 칸을 덮어쓰지 않게, 읽은 값을 이미 저장된 것으로 본다
        autosave: createAutosave(storage, loaded.data, { holdCollege: loaded.collegeCorrupt !== null }),
        corrupt: loaded.reason,
        collegeCorrupt: loaded.collegeCorrupt,
      }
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
  const { route, go, closeDetail } = useRoute()
  const [settingsOpen, setSettingsOpen] = useState(false)

  const shownTab = useRef(route.tab)
  useEffect(() => {
    if (shownTab.current === route.tab) return
    shownTab.current = route.tab
    window.scrollTo(0, 0)
  }, [route.tab])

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
      <TopBar tab={route.tab} data={data} onSettings={() => setSettingsOpen(true)} />
      <main>
        {corruptReason !== null && (
          <p className="notice" role="alert">
            저장된 성적을 읽을 수 없어요. {corruptReason} 원래 값을 지우지 않으려고 자동 저장을 멈췄어요. 설정에서 초기화하거나 백업 파일을 불러오면 다시 저장해요.
          </p>
        )}
        {collegeReason !== null && (
          <p className="notice" role="alert">
            저장된 대학 정보를 읽을 수 없어요. {collegeReason} 원래 값을 지우지 않으려고 대학 정보만 저장을 멈췄어요. 성적은 그대로
            저장돼요. 설정에서 초기화하거나 백업 파일을 불러오면 다시 저장해요.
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
        {/* 다른 탭을 보는 동안에도 고른 학기와 열어 둔 과목이 남도록 숨기기만 한다 */}
        <div hidden={route.tab !== 'home'}>
          <Home data={data} dispatch={dispatch} go={go} />
        </div>
        <div hidden={route.tab !== 'grades'}>
          <CourseList courses={data.courses} dispatch={dispatch} confirm={setConfirmation} />
        </div>
        <div hidden={route.tab !== 'goal'}>
          <GoalPanel data={data} dispatch={dispatch} />
          <ScenarioPanel data={data} dispatch={dispatch} />
        </div>
        <div hidden={route.tab !== 'college'}>
          <CollegeTab
            data={data}
            dispatch={dispatch}
            confirm={setConfirmation}
            detail={route.detail}
            onOpen={id => go({ tab: 'college', detail: id })}
            onClose={closeDetail}
          />
        </div>
      </main>
      <div className="picture" aria-hidden="true" inert>
        <Summary courses={data.courses} />
      </div>
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onTheme={setTheme}
        data={data}
        confirm={setConfirmation}
        onImport={importData}
        onReset={reset}
      />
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
