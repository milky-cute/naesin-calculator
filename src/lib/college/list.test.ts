import { expect, test } from 'vitest'
import { createEmptyCollege } from '../defaults'
import type { College, CustomTrack } from '../types'
import { buildList, findItem } from './list'

const custom: CustomTrack = { id: 'x1', unit: '', name: '가상전형', type: '교과', cut50: null, cut70: null, resultYear: null, minimumMemo: '' }
const college = (patch: Partial<College> = {}): College => ({
  ...createEmptyCollege(),
  list: [
    { universityId: 'ajou', custom: [custom] },
    { universityId: 'sogang', custom: [] },
  ],
  ...patch,
})
const shape = (c: College, filter: Parameters<typeof buildList>[1] = '전체') => {
  const { starred, groups } = buildList(c, filter)
  return { starred: starred.map(i => i.id), groups: groups.map(g => [g.entry.universityId, g.items.map(i => i.id), g.hidden]) }
}

test('관심 전형은 위 묶음에만 있고 별을 끄면 제자리로 돌아간다', () => {
  expect(shape(college())).toEqual({ starred: [], groups: [['ajou', ['x1'], 0], ['sogang', ['sogang-1', 'sogang-2'], 0]] })
  expect(shape(college({ starred: ['sogang-1', 'x1'] }))).toEqual({
    starred: ['sogang-1', 'x1'],
    groups: [['ajou', [], 1], ['sogang', ['sogang-2'], 1]],
  })
})

test('필터는 두 묶음에 모두 적용하고, 맞는 전형이 없는 대학은 빼고 보여준다', () => {
  expect(shape(college({ starred: ['sogang-1'] }), '종합')).toEqual({ starred: [], groups: [['sogang', ['sogang-2'], 0]] })
  expect(shape(college(), '과기원')).toEqual({ starred: [], groups: [] })
})

test('조사하지 않은 대학은 전형이 없어도 전체에서 보인다', () => {
  expect(shape(college({ list: [{ universityId: 'ajou', custom: [] }] }))).toEqual({ starred: [], groups: [['ajou', [], 0]] })
})

test('목록에 없는 전형의 별은 무시한다', () => {
  expect(shape(college({ starred: ['yonsei-1', 'nope'] })).starred).toEqual([])
})

test('상세 창에 보여줄 전형은 내 목록에 있는 것만 찾는다', () => {
  expect(findItem(college(), 'sogang-1')).toMatchObject({ kind: 'track', universityId: 'sogang', type: '교과' })
  expect(findItem(college(), 'x1')).toMatchObject({ kind: 'custom', universityId: 'ajou', custom })
  expect(findItem(college(), 'yonsei-1')).toBeUndefined()
})
