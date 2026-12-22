export type SemesterId = '1-1' | '1-2' | '2-1' | '2-2' | '3-1' | '3-2'
export type SubjectGroup = '국어' | '수학' | '영어' | '사회' | '과학' | '기타'
export type Grade5 = 1 | 2 | 3 | 4 | 5
/** 'none'은 등급 없음, null은 미입력 */
export type GradeValue = Grade5 | 'none' | null

export interface Course {
  id: string
  semester: SemesterId
  name: string
  group: SubjectGroup
  /** 1 이상의 정수 */
  credits: number
  grade: GradeValue
  rank: number | null
  /** 본인 포함. null이면 1명으로 본다 */
  tieCount: number | null
  headcount: number | null
}

export type ScenarioId = 'A' | 'B'
/** 과목 id → 바꾼 등급 */
export type Overrides = Record<string, Grade5>

export interface Goal {
  target: number | null
  thirdYearCredits: number | null
}

export interface AppData {
  version: 1
  courses: Course[]
  scenarios: Record<ScenarioId, Overrides>
  goal: Goal
}

export const SEMESTERS: readonly SemesterId[] = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2']
export const GROUPS: readonly SubjectGroup[] = ['국어', '수학', '영어', '사회', '과학', '기타']
export const GRADES: readonly Grade5[] = [1, 2, 3, 4, 5]
