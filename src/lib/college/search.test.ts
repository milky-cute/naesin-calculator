import { describe, expect, test } from 'vitest'
import { keepWhileComposing, searchUniversities } from './search'

const names = (query: string) => searchUniversities(query).map(u => u.name)

test('이름과 줄임말로 찾는다', () => {
  expect(names('서울대')[0]).toBe('서울대학교')
  expect(names('카이스트')[0]).toBe('한국과학기술원')
  expect(names('kaist')[0]).toBe('한국과학기술원')
  expect(names(' 서울 시립대 ')[0]).toBe('서울시립대학교')
  expect(names('서울과기대')[0]).toBe('서울과학기술대학교')
})

test('앞부분이 같은 이름이 중간에 든 이름보다 먼저 나온다', () => {
  const found = names('경희')
  expect(found[0]).toBe('경희대학교')
  const catholic = names('가톨릭')
  expect(catholic[0]).toBe('가톨릭대학교')
  expect(catholic).toContain('대구가톨릭대학교')
  const lastPrefix = catholic.findLastIndex(n => n.startsWith('가톨릭'))
  expect(lastPrefix).toBeLessThan(catholic.indexOf('대구가톨릭대학교'))
})

test('초성으로 찾는다', () => {
  expect(names('ㅂㅅㄷ')).toContain('부산대학교')
  expect(names('ㅇㅎㅇㅈ')).toContain('이화여자대학교')
  expect(names('ㅋㅇㅅㅌ')).toEqual(['한국과학기술원'])
})

test('자판이 합친 겹자음도 찾는다', () => {
  expect(names('ㅄㄷ')).toContain('부산대학교')
  expect(names('ㅄㄷ')).toEqual(names('ㅂㅅㄷ'))
})

test('빈 검색어와 없는 이름은 결과가 없고, 많으면 10개까지만 보여준다', () => {
  expect(names('')).toEqual([])
  expect(names('   ')).toEqual([])
  expect(names('없는이름')).toEqual([])
  expect(names('대')).toHaveLength(10)
})

describe('한글을 조합하는 동안', () => {
  const [ajou] = searchUniversities('아주대')

  test('잠깐 맞는 대학이 없으면 직전 결과를 유지한다', () => {
    expect(keepWhileComposing([], [ajou], true)).toEqual([ajou])
  })

  test('새 결과가 있거나 조합이 끝나면 지금 결과를 쓴다', () => {
    const [sogang] = searchUniversities('서강대')
    expect(keepWhileComposing([sogang], [ajou], true)).toEqual([sogang])
    expect(keepWhileComposing([], [ajou], false)).toEqual([])
  })
})
