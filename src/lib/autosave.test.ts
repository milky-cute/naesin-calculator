import { expect, test } from 'vitest'
import { reducer, type Action } from '../state'
import { createAutosave } from './autosave'
import { createDefaultData } from './defaults'
import { DATA_KEY, parseData, saveData } from './storage'
import { makeStorage } from './testStorage'
import type { AppData } from './types'

const initial: AppData = createDefaultData()

/** 저장소 하나를 함께 쓰는 탭들. 한 탭이 쓰면 다른 탭은 받은 값을 앱처럼 곧바로 자동 저장에 넘긴다 */
function openTabs(count: number) {
  const shared = makeStorage()
  saveData(shared, initial)
  const writes: number[] = []
  const tabs = Array.from({ length: count }, (_, me) => {
    const storage: Storage = {
      ...shared,
      setItem(key, value) {
        writes.push(me)
        if (writes.length > 50) throw new Error('저장이 되풀이됨')
        shared.setItem(key, value)
        for (const other of tabs) if (other !== tab) other.onStorage(value)
      },
    }
    const autosave = createAutosave(storage, initial)
    const tab = {
      data: initial,
      edit(action: Action) {
        tab.data = reducer(tab.data, action)
        return autosave.save(tab.data)
      },
      onStorage(text: string) {
        const received = autosave.receive(text, tab.data)
        if (!received) return
        tab.data = reducer(tab.data, { type: 'replace', data: received })
        autosave.save(tab.data)
      },
    }
    return tab
  })
  return { tabs, writes, shared }
}

test('두 탭에서 번갈아 고쳐도 고친 횟수만큼만 저장하고 변경이 모두 남는다', () => {
  const { tabs, writes, shared } = openTabs(2)
  const [one, two] = tabs
  const ids = initial.courses.map(c => c.id)
  one.edit({ type: 'updateCourse', id: ids[0], patch: { grade: 1 } })
  two.edit({ type: 'updateCourse', id: ids[1], patch: { grade: 2 } })
  one.edit({ type: 'updateCourse', id: ids[2], patch: { grade: 3 } })
  two.edit({ type: 'updateCourse', id: ids[3], patch: { grade: 4 } })
  expect(writes).toEqual([0, 1, 0, 1])
  expect(one.data).toEqual(two.data)
  expect(one.data.courses.slice(0, 4).map(c => c.grade)).toEqual([1, 2, 3, 4])
  expect(parseData(shared.getItem(DATA_KEY)!)).toEqual({ ok: true, migrated: false, data: one.data })
})

test('처음 읽은 데이터는 다시 저장하지 않는다', () => {
  expect(createAutosave(makeStorage(), initial).save(initial)).toBe('skipped')
  expect(createAutosave(makeStorage(), null).save(initial)).toBe('saved')
})

test('받은 값을 이 탭에서 고치면 저장한다', () => {
  const s = makeStorage()
  const autosave = createAutosave(s, initial)
  const received = autosave.receive(JSON.stringify(initial), initial)!
  expect(autosave.save(received)).toBe('skipped')
  expect(s.getItem(DATA_KEY)).toBeNull()
  expect(autosave.save(reducer(received, { type: 'setGoal', patch: { target: 1.5 } }))).toBe('saved')
})

test('깨진 값을 받으면 무시한다', () => {
  const s = makeStorage()
  const autosave = createAutosave(s, initial)
  expect(autosave.receive('{', initial)).toBeNull()
  expect(autosave.save(initial)).toBe('skipped')
  expect(s.length).toBe(0)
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
  const autosave = createAutosave(storage, null)
  expect(autosave.save(initial)).toBe('failed')
  full = false
  expect(autosave.save(initial)).toBe('saved')
})

test('화면에 반영하기 전에 변경이 잇달아 와도 먼저 받은 값을 되저장하지 않는다', () => {
  const s = makeStorage()
  const autosave = createAutosave(s, initial)
  const first = autosave.receive(JSON.stringify(reducer(initial, { type: 'setGoal', patch: { target: 2 } })), initial)!
  const second = autosave.receive(JSON.stringify(reducer(initial, { type: 'setGoal', patch: { target: 3 } })), initial)!
  expect(autosave.save(first)).toBe('skipped')
  expect(autosave.save(second)).toBe('skipped')
  expect(s.length).toBe(0)
})

/** 업데이트 전부터 열려 있던 탭이 저장하는 버전 1 글자 */
function asV1(data: AppData) {
  const { college: _, ...rest } = data
  return JSON.stringify({ ...rest, version: 1 })
}

test('예전 탭이 버전 1로 저장한 값을 받으면 성적은 받고 대학 목록은 지키며 한 번만 저장한다', () => {
  const s = makeStorage()
  const mine = reducer(initial, { type: 'addUniversity', universityId: 'ajou' })
  const autosave = createAutosave(s, mine)
  const edited = reducer(initial, { type: 'setGoal', patch: { target: 2 } })
  const received = autosave.receive(asV1(edited), mine)!
  expect(received.goal.target).toBe(2)
  expect(received.courses).toEqual(edited.courses)
  expect(received.college).toEqual(mine.college)
  expect(autosave.save(received)).toBe('saved')
  expect(autosave.save(received)).toBe('skipped')
  expect(parseData(s.getItem(DATA_KEY)!)).toEqual({ ok: true, migrated: false, data: received })
})

test('새 탭 둘과 예전 탭이 함께 열려 있어도 저장이 되풀이되지 않고 목록이 남는다', () => {
  const { tabs, writes, shared } = openTabs(2)
  const [one, two] = tabs
  one.edit({ type: 'addUniversity', universityId: 'ajou' })
  expect(writes).toEqual([0])
  // 예전 탭: 버전 2를 읽지 못해 자기 성적만 버전 1로 쓴다
  const old = asV1(reducer(initial, { type: 'setGoal', patch: { target: 2 } }))
  shared.setItem(DATA_KEY, old)
  one.onStorage(old)
  two.onStorage(old)
  expect(writes.length).toBeLessThanOrEqual(3)
  for (const tab of tabs) {
    expect(tab.data.goal.target).toBe(2)
    expect(tab.data.college.list.map(e => e.universityId)).toEqual(['ajou'])
  }
  expect(parseData(shared.getItem(DATA_KEY)!)).toMatchObject({ ok: true, migrated: false })
})
