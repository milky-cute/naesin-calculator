import { GRADES, GROUPS, SEMESTERS, type AppData, type Course, type Goal, type GradeValue, type Overrides } from './types'

export const PREFIX = 'naesin-calculator:'
export const DATA_KEY = `${PREFIX}data`
export const THEME_KEY = `${PREFIX}theme`

/** 화면에 그대로 보여줄 이유를 담는다 */
class InvalidData extends Error {}

type Dict = Record<string, unknown>

function check(ok: boolean, reason: string): asserts ok {
  if (!ok) throw new InvalidData(reason)
}

const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v)
const isInteger = (v: unknown, min: number): v is number => Number.isSafeInteger(v) && (v as number) >= min
const isOneOf = <T>(list: readonly T[], v: unknown): v is T => (list as readonly unknown[]).includes(v)

function readCourse(v: unknown, index: number): Course {
  const where = `${index + 1}번째 과목`
  check(isDict(v), `${where}을 읽을 수 없어요.`)
  const { id, semester, name, group, credits, grade } = v
  check(typeof id === 'string' && id !== '', `${where}의 id가 잘못됐어요.`)
  check(isOneOf(SEMESTERS, semester), `${where}의 학기가 잘못됐어요.`)
  check(typeof name === 'string', `${where}의 이름이 잘못됐어요.`)
  check(isOneOf(GROUPS, group), `${where}의 교과군이 잘못됐어요.`)
  check(isInteger(credits, 1), `${where}의 학점은 1 이상의 정수여야 해요.`)
  check(isOneOf<GradeValue>([...GRADES, 'none', null], grade), `${where}의 등급이 잘못됐어요.`)
  const count = (key: 'rank' | 'tieCount' | 'headcount') => {
    const n = v[key] ?? null
    check(n === null || isInteger(n, 1), `${where}의 석차 정보는 1 이상의 정수여야 해요.`)
    return n
  }
  return { id, semester, name, group, credits, grade, rank: count('rank'), tieCount: count('tieCount'), headcount: count('headcount') }
}

function readOverrides(v: unknown): Overrides {
  check(isDict(v), '예측 정보를 읽을 수 없어요.')
  return Object.fromEntries(
    Object.entries(v).map(([id, grade]) => {
      check(isOneOf(GRADES, grade), '예측 등급이 잘못됐어요.')
      return [id, grade]
    }),
  )
}

function readGoal(v: unknown): Goal {
  check(isDict(v), '목표 정보를 읽을 수 없어요.')
  const { target, thirdYearCredits } = v
  check(target === null || (typeof target === 'number' && target >= 1 && target <= 5), '목표 평균은 1부터 5 사이의 숫자여야 해요.')
  check(thirdYearCredits === null || isInteger(thirdYearCredits, 0), '3학년 예상 학점은 0 이상의 정수여야 해요.')
  return { target, thirdYearCredits }
}

function readData(text: string): AppData {
  let v: unknown
  try {
    v = JSON.parse(text)
  } catch {
    throw new InvalidData('파일이 깨졌거나 JSON 형식이 아니에요.')
  }
  check(isDict(v), '내신 계산기 데이터가 아니에요.')
  check(v.version === 1, '이 앱이 모르는 버전의 데이터예요.')
  check(Array.isArray(v.courses), '과목 목록이 없어요.')
  const courses = v.courses.map(readCourse)
  check(new Set(courses.map(c => c.id)).size === courses.length, 'id가 같은 과목이 있어요.')
  check(isDict(v.scenarios), '예측 정보가 없어요.')
  return {
    version: 1,
    courses,
    scenarios: { A: readOverrides(v.scenarios.A), B: readOverrides(v.scenarios.B) },
    goal: readGoal(v.goal),
  }
}

export function parseData(text: string): { ok: true; data: AppData } | { ok: false; reason: string } {
  try {
    return { ok: true, data: readData(text) }
  } catch (e) {
    if (e instanceof InvalidData) return { ok: false, reason: e.message }
    throw e
  }
}

export function loadData(
  s: Storage,
): { kind: 'ok'; data: AppData } | { kind: 'empty' } | { kind: 'corrupt'; reason: string } | { kind: 'unavailable' } {
  let text: string | null
  try {
    text = s.getItem(DATA_KEY)
  } catch {
    return { kind: 'unavailable' }
  }
  if (text === null) return { kind: 'empty' }
  const parsed = parseData(text)
  return parsed.ok ? { kind: 'ok', data: parsed.data } : { kind: 'corrupt', reason: parsed.reason }
}

export function saveData(s: Storage, data: AppData): boolean {
  try {
    s.setItem(DATA_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

/** 같은 주소의 다른 사이트 값은 건드리지 않고 이 앱의 키만 지운다 */
export function clearOwnKeys(s: Storage): void {
  const keys = Array.from({ length: s.length }, (_, i) => s.key(i))
  for (const key of keys) if (key?.startsWith(PREFIX)) s.removeItem(key)
}

/** 숫자로만 된 min 이상의 정수. 아니면 null */
export function parseInteger(text: string, min: number): number | null {
  const trimmed = text.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const n = Number(trimmed)
  return isInteger(n, min) ? n : null
}

/** 1부터 5까지의 목표 평균. 아니면 null */
export function parseTarget(text: string): number | null {
  const trimmed = text.trim()
  if (!/^\d+(\.\d*)?$/.test(trimmed)) return null
  const n = Number(trimmed)
  return n >= 1 && n <= 5 ? n : null
}
