import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const root = join(import.meta.dirname, '..')
const read = path => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n')

test('배포하는 글꼴 라이선스가 pretendard 패키지의 전문과 같다', () => {
  const license = read('public/pretendard-LICENSE.txt')
  expect(license).toContain('SIL OPEN FONT LICENSE Version 1.1')
  expect(license).toBe(read('node_modules/pretendard/dist/LICENSE.txt'))
})
