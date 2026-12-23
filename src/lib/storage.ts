import { createEmptyCollege } from './defaults'
import {
  EXAM_AREAS,
  GRADES,
  GROUPS,
  SEMESTERS,
  TRACK_TYPES,
  type AppData,
  type College,
  type CollegeEntry,
  type Course,
  type CustomTrack,
  type ExamArea,
  type Goal,
  type GradeValue,
  type Overrides,
} from './types'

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

const isCut = (v: unknown): v is number | null => v === null || (typeof v === 'number' && v >= 1 && v <= 9)
const isUnique = (ids: string[]) => new Set(ids).size === ids.length

function readCustomTrack(v: unknown): CustomTrack {
  check(isDict(v), '직접 입력한 전형을 읽을 수 없어요.')
  const { id, unit, name, type, cut50, cut70, resultYear, minimumMemo } = v
  check(typeof id === 'string' && id !== '', '직접 입력한 전형의 id가 잘못됐어요.')
  check(
    typeof unit === 'string' && typeof name === 'string' && typeof minimumMemo === 'string',
    '직접 입력한 전형의 이름이나 메모가 잘못됐어요.',
  )
  check(isOneOf(TRACK_TYPES, type), '직접 입력한 전형의 유형이 잘못됐어요.')
  check(isCut(cut50) && isCut(cut70), '직접 입력한 입결은 1부터 9 사이의 숫자여야 해요.')
  check(resultYear === null || isInteger(resultYear, 1), '직접 입력한 입결 학년도가 잘못됐어요.')
  return { id, unit, name, type, cut50, cut70, resultYear, minimumMemo }
}

function readCollegeEntry(v: unknown): CollegeEntry {
  check(isDict(v) && typeof v.universityId === 'string' && v.universityId !== '', '대학 목록이 잘못됐어요.')
  check(Array.isArray(v.custom), '직접 입력한 전형 목록이 없어요.')
  const custom = v.custom.map(readCustomTrack)
  check(isUnique(custom.map(t => t.id)), 'id가 같은 직접 입력 전형이 있어요.')
  return { universityId: v.universityId, custom }
}

function readCollege(v: unknown): College {
  check(isDict(v), '대학 정보가 없어요.')
  check(Array.isArray(v.list), '대학 목록이 없어요.')
  const list = v.list.map(readCollegeEntry)
  check(isUnique(list.map(e => e.universityId)), '같은 대학이 두 번 들어 있어요.')
  check(isOneOf(['average', 'rank'] as const, v.basis), '환산 방법이 잘못됐어요.')
  const { exam } = v
  check(isDict(exam), '수능 예상 등급이 없어요.')
  const grades = EXAM_AREAS.map(area => {
    const grade = exam[area] ?? null
    check(grade === null || (isInteger(grade, 1) && grade <= 9), '수능 예상 등급은 1부터 9까지의 정수여야 해요.')
    return [area, grade]
  })
  return { list, basis: v.basis, exam: Object.fromEntries(grades) as Record<ExamArea, number | null> }
}

/** migrated는 버전 1을 버전 2로 바꿔 읽었다는 뜻이다 */
function readData(text: string): { data: AppData; migrated: boolean } {
  let v: unknown
  try {
    v = JSON.parse(text)
  } catch {
    throw new InvalidData('파일이 깨졌거나 JSON 형식이 아니에요.')
  }
  check(isDict(v), '내신 계산기 데이터가 아니에요.')
  check(v.version === 1 || v.version === 2, '이 앱이 모르는 버전의 데이터예요.')
  check(Array.isArray(v.courses), '과목 목록이 없어요.')
  const courses = v.courses.map(readCourse)
  check(isUnique(courses.map(c => c.id)), 'id가 같은 과목이 있어요.')
  check(isDict(v.scenarios), '예측 정보가 없어요.')
  const migrated = v.version === 1
  return {
    migrated,
    data: {
      version: 2,
      courses,
      scenarios: { A: readOverrides(v.scenarios.A), B: readOverrides(v.scenarios.B) },
      goal: readGoal(v.goal),
      college: migrated ? createEmptyCollege() : readCollege(v.college),
    },
  }
}

export function parseData(text: string): { ok: true; data: AppData; migrated: boolean } | { ok: false; reason: string } {
  try {
    return { ok: true, ...readData(text) }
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

/** 1부터 9까지, 소수 둘째 자리까지의 입결 컷. 아니면 null */
export function parseCut(text: string): number | null {
  const trimmed = text.trim()
  if (!/^\d(\.\d{0,2})?$/.test(trimmed)) return null
  const n = Number(trimmed)
  return n >= 1 && n <= 9 ? n : null
}
