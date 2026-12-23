import { expect, test } from 'vitest'
import { creditsAfterEdit } from './creditsEdit'

const edit = (text: string, current = 4) => creditsAfterEdit({ text, opened: '4', current })

test('올바른 값이면 저장한다', () => {
  expect(edit('3')).toBe(3)
  expect(edit(' 12 ')).toBe(12)
})

test.each(['', '  ', '0', '-1', '2.5', '삼', '1e2'])('빈칸이나 잘못된 값 "%s"은 원래 값을 유지한다', text => {
  expect(edit(text)).toBe(4)
})

test('고치지 않고 나가면 그사이 다른 탭에서 바뀐 값을 덮지 않는다', () => {
  expect(edit('4', 2)).toBe(2)
})
