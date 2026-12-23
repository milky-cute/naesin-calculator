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

/** 비교에 쓰는 9등급 환산 방법 */
export type Basis = 'average' | 'rank'

export interface College {
  /** 배열 순서가 화면 순서다 */
  list: CollegeEntry[]
  /** auto는 석차를 넣은 과목이 있으면 석차, 없으면 평균 */
  basis: Basis | 'auto'
  /** 수능 예상 등급 1~9 */
  exam: Record<ExamArea, number | null>
  /** 관심 전형 id. 배열 순서가 화면 순서다 */
  starred: string[]
}

/** 메모리와 백업 파일의 모양. 브라우저에는 성적과 대학 정보를 두 칸에 나눠 저장한다(storage.ts) */
export interface AppData {
  version: 2
  courses: Course[]
  scenarios: Record<ScenarioId, Overrides>
  goal: Goal
  college: College
}

export type Grades = Pick<AppData, 'courses' | 'scenarios' | 'goal'>

export const SEMESTERS: readonly SemesterId[] = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2']
export const GROUPS: readonly SubjectGroup[] = ['국어', '수학', '영어', '사회', '과학', '기타']
export const EXAM_AREAS: readonly ExamArea[] = ['국어', '수학', '영어', '사회탐구', '과학탐구', '한국사']
export const TRACK_TYPES: readonly TrackType[] = ['교과', '종합', '과기원']
export const GRADES: readonly Grade5[] = [1, 2, 3, 4, 5]
