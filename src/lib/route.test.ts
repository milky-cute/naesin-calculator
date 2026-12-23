import { expect, test } from 'vitest'
import { parseRoute, routeHash, TABS } from './route'

test('탭은 네 개다', () => {
  expect(TABS.map(([id, label]) => [id, label])).toEqual([['home', '홈'], ['grades', '성적'], ['goal', '목표'], ['college', '대학']])
})

test.each([
  ['', 'home', null],
  ['#', 'home', null],
  ['#x', 'home', null],
  ['#home', 'home', null],
  ['#grades', 'grades', null],
  ['#goal', 'goal', null],
  ['#goal/x', 'goal', null],
  ['#college', 'college', null],
  ['#college/', 'college', null],
  ['#college/sogang-1', 'college', 'sogang-1'],
  ['#college/a%2Fb%20%EA%B0%80', 'college', 'a/b 가'],
  // 잘못 인코딩된 주소로 들어와도 깨지지 않는다
  ['#college/%E0%A4%A', 'college', null],
  // 예전 주소
  ['#input', 'grades', null],
  ['#plan', 'goal', null],
  ['#summary', 'home', null],
])('%s → %s %s', (hash, tab, detail) => {
  expect(parseRoute(hash)).toEqual({ tab, detail })
})

test('주소로 바꿨다가 되돌리면 같다', () => {
  for (const [tab] of TABS) expect(parseRoute(routeHash({ tab, detail: null }))).toEqual({ tab, detail: null })
  const detail = { tab: 'college', detail: 'a/b 가%' } as const
  expect(parseRoute(routeHash(detail))).toEqual(detail)
})
