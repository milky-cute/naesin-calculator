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

export type ExamArea = '국어' | '수학' | '영어' | '사회탐구' | '과학탐구' | '한국사'
export type TrackType = '교과' | '종합' | '과기원'

/** 사용자가 직접 입력한 전형 */
export interface CustomTrack {
  id: string
  /** 모집단위 */
  unit: string
  name: string
  type: TrackType
  /** 컷은 9등급제 기준 1~9 */
  cut50: number | null
  cut70: number | null
  resultYear: number | null
  minimumMemo: string
}

export interface CollegeEntry {
  universityId: string
  custom: CustomTrack[]
}

export interface College {
  /** 배열 순서가 화면 순서다 */
  list: CollegeEntry[]
  /** 비교에 쓸 9등급 환산 방법 */
  basis: 'average' | 'rank'
  /** 수능 예상 등급 1~9 */
  exam: Record<ExamArea, number | null>
}

export interface AppData {
  version: 2
  courses: Course[]
  scenarios: Record<ScenarioId, Overrides>
  goal: Goal
  college: College
}

export const SEMESTERS: readonly SemesterId[] = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2']
export const GROUPS: readonly SubjectGroup[] = ['국어', '수학', '영어', '사회', '과학', '기타']
export const EXAM_AREAS: readonly ExamArea[] = ['국어', '수학', '영어', '사회탐구', '과학탐구', '한국사']
export const TRACK_TYPES: readonly TrackType[] = ['교과', '종합', '과기원']
export const GRADES: readonly Grade5[] = [1, 2, 3, 4, 5]
