import { expect, test } from 'vitest'
import { findBadEmails } from './emails.mjs'

const ok = '201289323+milky-cute@users.noreply.github.com'

test('noreply 주소만 있으면 통과한다', () => {
  expect(findBadEmails(`a1 ${ok} ${ok}`)).toEqual([])
  expect(findBadEmails('')).toEqual([])
})

test('작성자나 커미터 중 하나라도 다르면 그 줄을 돌려준다', () => {
  expect(findBadEmails(`a1 ${ok} ${ok}\nb2 ${ok} me@example.com`)).toEqual([`b2 ${ok} me@example.com`])
  expect(findBadEmails(`c3 me@example.com ${ok}\r\n`)).toEqual([`c3 me@example.com ${ok}`])
})

test('noreply처럼 보이는 다른 주소와 빈 주소도 잡는다', () => {
  expect(findBadEmails(`d4 ${ok} x@users.noreply.github.com.example.com`)).toHaveLength(1)
  expect(findBadEmails(`e5 ${ok} `)).toHaveLength(1)
})
