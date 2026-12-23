import { describe, expect, test } from 'vitest'
import { reducer, type Action } from '../state'
import { createAutosave } from './autosave'
import { createDefaultData } from './defaults'
import { COLLEGE_KEY, DATA_KEY, loadData, saveBoth } from './storage'
import { makeStorage } from './testStorage'
import type { AppData } from './types'

const initial: AppData = createDefaultData()
const ids = initial.courses.map(c => c.id)
const gradeOf = (i: number, grade: 1 | 2 | 3 | 4 | 5): Action => ({ type: 'updateCourse', id: ids[i], patch: { grade } })
const ajou: Action = { type: 'addUniversity', universityId: 'ajou' }
const grades = (data: AppData) => data.courses.slice(0, 4).map(c => c.grade)
const list = (data: AppData) => data.college.list.map(e => e.universityId)

function read(s: Storage): AppData {
  const loaded = loadData(s)
  if (loaded.kind !== 'ok') throw new Error(loaded.kind)
  return loaded.data
}

/** 저장소 하나를 함께 쓰는 탭들. 한 탭이 쓰면 열려 있는 다른 탭이 받는다 */
function browser(start: Record<string, string> = {}) {
  const shared = makeStorage(start)
  const writes: [tab: string, key: string][] = []
  const tabs = new Set<{ receive(key: string, value: string | null): void }>()
  const storageFor = (name: string, self: () => { receive(key: string, value: string | null): void }): Storage => {
    const tell = (key: string, value: string | null) => {
      for (const tab of [...tabs]) if (tab !== self()) tab.receive(key, value)
    }
    return {
      ...shared,
      setItem(key, value) {
        writes.push([name, key])
        if (writes.length > 60) throw new Error('저장이 되풀이됨')
        shared.setItem(key, value)
        tell(key, value)
      },
      removeItem(key) {
        shared.removeItem(key)
        tell(key, null)
      },
    }
  }

  /** 새 버전의 탭. App처럼 받은 값도 곧바로 자동 저장에 넘긴다 */
  const openNew = (name: string) => {
    const tab = {
      data: initial,
      storage: null as never as Storage,
      edit(action: Action) {
        tab.data = reducer(tab.data, action)
        return autosave.save(tab.data)
      },
      importAll(data: AppData) {
        if (!autosave.saveAll(data)) return false
        tab.data = data
        return true
      },
      receive(key: string, value: string | null) {
        if (key === DATA_KEY && value !== null) {
          const received = autosave.receiveGrades(value)
          if (received) tab.data = reducer(tab.data, { type: 'replaceGrades', grades: received })
        }
        if (key === COLLEGE_KEY) {
          const received = autosave.receiveCollege(value)
          if (received) tab.data = reducer(tab.data, { type: 'setCollege', college: received })
        }
        autosave.save(tab.data)
      },
      close: () => void tabs.delete(tab),
    }
    tab.storage = storageFor(name, () => tab)
    const loaded = loadData(tab.storage)
    if (loaded.kind === 'ok') tab.data = loaded.data
    const autosave = createAutosave(tab.storage, loaded.kind === 'ok' && !loaded.split ? null : tab.data)
    autosave.save(tab.data)
    tabs.add(tab)
    return tab
  }

  /** 공개된 버전의 탭: 성적 칸의 버전 1만 읽고, 고치면 자기 성적 전체를 버전 1로 쓴다 */
  const openOld = () => {
    type V1 = Omit<AppData, 'version' | 'college'> & { version: number }
    const parse = (text: string | null): V1 | null => {
      const v = text === null ? null : (JSON.parse(text) as V1)
      return v?.version === 1 ? v : null
    }
    const { college: _, ...rest } = initial
    const tab = {
      data: parse(shared.getItem(DATA_KEY)) ?? { ...rest, version: 1 },
      edit(i: number, grade: 1 | 2 | 3 | 4 | 5) {
        tab.data = { ...tab.data, courses: tab.data.courses.map((c, k) => (k === i ? { ...c, grade } : c)) }
        storage.setItem(DATA_KEY, JSON.stringify(tab.data))
      },
      reset() {
        storage.removeItem(DATA_KEY)
        storage.removeItem(COLLEGE_KEY)
        tab.data = { ...rest, version: 1 }
        storage.setItem(DATA_KEY, JSON.stringify(tab.data))
      },
      receive(key: string, value: string | null) {
        const received = key === DATA_KEY ? parse(value) : null
        if (received) tab.data = received
      },
    }
    const storage = storageFor('old', () => tab)
    tabs.add(tab)
    return tab
  }
  return { shared, writes, openNew, openOld }
}

describe('새 탭끼리', () => {
  test('번갈아 고쳐도 고친 횟수만큼만 저장하고 변경이 모두 남는다', () => {
    const { shared, writes, openNew } = browser()
    const [one, two] = [openNew('one'), openNew('two')]
    expect(writes).toEqual([])
    one.edit(gradeOf(0, 1))
    two.edit(ajou)
    one.edit(gradeOf(1, 2))
    two.edit({ type: 'setBasis', basis: 'rank' })
    // 고친 칸만 쓴다
    expect(writes).toEqual([['one', DATA_KEY], ['two', COLLEGE_KEY], ['one', DATA_KEY], ['two', COLLEGE_KEY]])
    expect(one.data).toEqual(two.data)
    expect(read(shared)).toEqual(one.data)
    expect(grades(one.data)).toEqual([1, 2, null, null])
    expect(list(one.data)).toEqual(['ajou'])
  })

  test('불러오기는 두 칸을 모두 바꾸고 다른 탭도 그 값을 받는다', () => {
    const { shared, writes, openNew } = browser()
    const [one, two] = [openNew('one'), openNew('two')]
    const backup = reducer(reducer(createDefaultData(), gradeOf(0, 5)), ajou)
    expect(one.importAll(backup)).toBe(true)
    expect(two.data).toEqual(backup)
    expect(read(shared)).toEqual(backup)
    expect(writes).toHaveLength(2)
  })
})

describe('공개된 버전의 탭과 함께', () => {
  test('번갈아 고쳐도 성적과 대학 목록이 모두 남는다', () => {
    const { shared, openNew, openOld } = browser()
    const old = openOld()
    const tab = openNew('new')
    tab.edit(gradeOf(0, 1))
    tab.edit(ajou)
    old.edit(1, 2)
    tab.edit(gradeOf(2, 3))
    old.edit(3, 4)
    expect(grades(tab.data)).toEqual([1, 2, 3, 4])
    expect(old.data.courses.slice(0, 4).map(c => c.grade)).toEqual([1, 2, 3, 4])
    expect(list(tab.data)).toEqual(['ajou'])
    expect(read(shared)).toEqual(tab.data)
  })

  test('새 탭을 닫은 뒤 옛 탭이 저장해도 다시 열면 대학 목록이 남아 있다', () => {
    const { openNew, openOld } = browser()
    const old = openOld()
    const tab = openNew('new')
    tab.edit(ajou)
    tab.edit(gradeOf(0, 1))
    tab.close()
    old.edit(1, 2)
    const again = openNew('again')
    expect(list(again.data)).toEqual(['ajou'])
    expect(grades(again.data)).toEqual([1, 2, null, null])
  })

  test('옛 탭에서 초기화하면 새 탭도 비고, 지운 목록을 되살려 쓰지 않는다', () => {
    const { shared, writes, openNew, openOld } = browser()
    const old = openOld()
    const tab = openNew('new')
    tab.edit(ajou)
    tab.edit(gradeOf(0, 1))
    writes.length = 0
    old.reset()
    expect(tab.data).toEqual(initial)
    expect(writes).toEqual([['old', DATA_KEY]])
    expect(shared.getItem(COLLEGE_KEY)).toBeNull()
  })
})

describe('한 칸에 저장된 버전 2 옮기기', () => {
  const oneCell = reducer(reducer(initial, ajou), gradeOf(0, 1))
  const text = JSON.stringify(oneCell)

  test('열면 두 칸으로 옮기고 잃는 것이 없다', () => {
    const { shared, writes, openNew } = browser({ [DATA_KEY]: text })
    const tab = openNew('new')
    expect(tab.data).toEqual(oneCell)
    expect(writes).toEqual([['new', COLLEGE_KEY], ['new', DATA_KEY]])
    expect(loadData(shared)).toEqual({ kind: 'ok', data: oneCell, split: true, collegeCorrupt: null })
  })

  test('옮기다 실패하면 원래 데이터를 남기고, 성적만 고쳐도 두 칸을 함께 다시 쓴다', () => {
    const s = makeStorage({ [DATA_KEY]: text })
    let full = true
    const storage: Storage = {
      ...s,
      setItem(k, v) {
        if (full && k === DATA_KEY) throw new Error('full')
        s.setItem(k, v)
      },
    }
    const autosave = createAutosave(storage, null)
    expect(autosave.save(oneCell)).toBe('failed')
    expect([s.getItem(DATA_KEY), s.getItem(COLLEGE_KEY)]).toEqual([text, null])
    full = false
    const edited = reducer(oneCell, gradeOf(1, 2))
    expect(autosave.save(edited)).toBe('saved')
    expect(read(s)).toEqual(edited)
  })
})

describe('저장과 받기', () => {
  test('처음 읽은 데이터는 다시 저장하지 않는다', () => {
    expect(createAutosave(makeStorage(), initial).save(initial)).toBe('skipped')
    expect(createAutosave(makeStorage(), null).save(initial)).toBe('saved')
  })

  test('화면에 반영하기 전에 변경이 잇달아 와도 먼저 받은 값을 되저장하지 않는다', () => {
    const s = makeStorage()
    const autosave = createAutosave(s, initial)
    const send = (target: number) => {
      const other = makeStorage()
      saveBoth(other, reducer(reducer(initial, { type: 'setGoal', patch: { target } }), ajou))
      const g = autosave.receiveGrades(other.getItem(DATA_KEY)!)!
      const college = autosave.receiveCollege(other.getItem(COLLEGE_KEY)!)!
      return reducer(reducer(initial, { type: 'replaceGrades', grades: g }), { type: 'setCollege', college })
    }
    const [first, second] = [send(2), send(3)]
    expect(autosave.save(first)).toBe('skipped')
    expect(autosave.save(second)).toBe('skipped')
    expect(s.length).toBe(0)
  })

  test('깨진 값을 받으면 무시한다', () => {
    const autosave = createAutosave(makeStorage(), initial)
    expect(autosave.receiveGrades('{')).toBeNull()
    expect(autosave.receiveCollege('{')).toBeNull()
  })

  test('저장에 실패하면 failed이고, 다음에 다시 시도한다', () => {
    let full = true
    const s = makeStorage()
    const storage: Storage = {
      ...s,
      setItem(k, v) {
        if (full) throw new Error('full')
        s.setItem(k, v)
      },
    }
    const autosave = createAutosave(storage, initial)
    const edited = reducer(initial, gradeOf(0, 1))
    expect(autosave.save(edited)).toBe('failed')
    full = false
    expect(autosave.save(edited)).toBe('saved')
    expect(s.getItem(COLLEGE_KEY)).toBeNull()
  })

  test('깨진 대학 칸은 불러오기 전까지 덮어쓰지 않고, 성적은 저장한다', () => {
    const s = makeStorage({ [COLLEGE_KEY]: '{' })
    const autosave = createAutosave(s, initial, { holdCollege: true })
    const edited = reducer(reducer(initial, gradeOf(0, 1)), ajou)
    expect(autosave.save(edited)).toBe('saved')
    expect(s.getItem(COLLEGE_KEY)).toBe('{')
    expect(s.getItem(DATA_KEY)).not.toBeNull()
    expect(autosave.saveAll(edited)).toBe(true)
    expect(read(s)).toEqual(edited)
    expect(autosave.save(reducer(edited, { type: 'setBasis', basis: 'rank' }))).toBe('saved')
    expect(read(s).college.basis).toBe('rank')
  })
})

test('성적 칸만 깨졌을 때 다른 탭이 성적을 저장해도 대학 칸은 그대로다', () => {
  const mine = [ajou, { type: 'toggleStar', id: 'sogang-1' } as Action].reduce(reducer, initial)
  const s = makeStorage()
  saveBoth(s, mine)
  s.setItem(DATA_KEY, '{깨짐')
  const before = s.getItem(COLLEGE_KEY)

  const loaded = loadData(s)
  if (loaded.kind !== 'corrupt') throw new Error(loaded.kind)
  expect(loaded.data.college).toEqual(mine.college)
  const autosave = createAutosave(s, loaded.data, { holdCollege: loaded.collegeCorrupt !== null })

  const { courses, scenarios, goal } = reducer(initial, gradeOf(0, 2))
  const text = JSON.stringify({ version: 1, courses, scenarios, goal })
  s.setItem(DATA_KEY, text)
  const shown = reducer(loaded.data, { type: 'replaceGrades', grades: autosave.receiveGrades(text)! })
  expect(autosave.save(shown)).toBe('skipped')
  expect(s.getItem(COLLEGE_KEY)).toBe(before)
})

test('두 칸이 모두 깨졌으면 성적을 받은 뒤에도 대학 칸을 덮어쓰지 않는다', () => {
  const s = makeStorage({ [DATA_KEY]: '{깨짐', [COLLEGE_KEY]: '{깨짐' })
  const loaded = loadData(s)
  if (loaded.kind !== 'corrupt') throw new Error(loaded.kind)
  expect(loaded.collegeCorrupt).toEqual(expect.any(String))
})
