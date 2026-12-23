import admissionsJson from '../../data/admissions.json'
import universitiesJson from '../../data/universities.json'
import type { ExamArea, SubjectGroup, TrackType } from '../types'

export interface University {
  id: string
  name: string
  /** 검색에 쓰는 줄임말. 공식 이름이 아니다 */
  aliases: string[]
  kind: string
  region: string
  campuses: { name: string; region: string }[]
  homepageUrl: string
  admissionUrl: string | null
}

export interface Source {
  kind: 'plan' | 'result'
  publisher: string
  title: string
  academicYear: number
  url: string
  landingUrl?: string
  checkedAt: string
}

/** '탐구'는 사회탐구와 과학탐구 중 더 좋은 등급이다 */
export type MinimumArea = ExamArea | '탐구'

export interface MinimumRule {
  /** 등급을 고를 수 있는 영역 */
  pool: MinimumArea[]
  inquiry: 'best1' | 'separate'
  /** 고를 영역 수 */
  count: number
  /** 고른 등급의 합. eachMax와 함께 쓰지 않는다 */
  sumMax?: number
  /** 고른 영역 각각의 등급 */
  eachMax?: number
  /** 꼭 골라야 하는 영역 */
  required: MinimumArea[]
  /** 고른 영역과 상관없이 따로 지켜야 하는 등급 */
  limits: Partial<Record<ExamArea, number>>
}

export interface Minimum {
  status: 'confirmed' | 'none' | 'unknown'
  /** 원문 문구 */
  text: string | null
  rule: MinimumRule | null
  page: number | null
  notes: string[]
}

/** 교과전형의 반영 교과 */
export interface Subjects {
  status: 'confirmed'
  text: string
  /** null이면 전 과목 */
  groups: SubjectGroup[] | null
  /** false면 이 앱의 입력만으로 실제 반영 방식을 따라 할 수 없다 */
  computable: boolean
  page: number
  notes: string[]
}

export interface Result {
  sourceId: string
  academicYear: number
  gradeScale: number
  track: string
  unit: string
  cut50: number | null
  cut70: number | null
  average: number | null
  basis: string
  page: number
  notes: string[]
}

export interface Track {
  id: string
  universityId: string
  unit: string
  campus: string | null
  track: string
  type: TrackType
  academicYear: number
  recruits: number | null
  elements: string | null
  minimum: Minimum
  subjects: Subjects | null
  result: Result | null
  sourceId: string | null
  /** PDF 파일의 쪽 순서(표지 = 1) */
  page: number | null
  checkedAt: string
  /** partial은 일부를 확인하지 못함, unknown은 원문을 찾지 못함 */
  status: 'confirmed' | 'partial' | 'unknown'
  notes: string[]
}

export interface Admissions {
  version: number
  checkedAt: string
  scope: string
  sources: Record<string, Source>
  tracks: Track[]
}

// JSON의 글자 값은 string으로 추론된다. 모양은 findProvenanceGaps와 테스트가 검사한다.
export const universities = universitiesJson.universities as readonly University[]
export const admissions = admissionsJson as unknown as Admissions

const byId = new Map(universities.map(u => [u.id, u]))
export const findUniversity = (id: string): University | undefined => byId.get(id)
export const tracksOf = (universityId: string): Track[] => admissions.tracks.filter(t => t.universityId === universityId)

/** 교과군으로 고를 수 없는 반영 과목의 이름 앞부분. 경희대 자연계열은 사회 교과 중 한국사만 반영한다 */
const EXTRA_COURSES: Record<string, readonly string[]> = { 'khu-1': ['한국사'], 'khu-4': ['한국사'] }
export const EXTRA_COURSE_TRACKS = Object.keys(EXTRA_COURSES)
export const extraCoursesOf = (trackId: string): readonly string[] => EXTRA_COURSES[trackId] ?? []

const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

/** 출처, 학년도, 쪽, 확인일이 없는 확정값과 모양이 잘못된 최저 규칙을 찾는다 */
export function findProvenanceGaps(a: Admissions): string[] {
  return a.tracks.flatMap(t => {
    const gaps: string[] = []
    const need = (ok: unknown, what: string) => {
      if (!ok) gaps.push(`${t.id}: ${what}`)
    }
    const needSource = (id: string | null, what: string) => {
      const s = id === null ? undefined : a.sources[id]
      need(s, `${what} 출처`)
      if (!s) return
      need(/^https?:\/\//.test(s.url), `${what} 출처 주소`)
      need(s.academicYear, `${what} 출처 학년도`)
      need(isDate(s.checkedAt), `${what} 출처 확인일`)
    }

    need(isDate(t.checkedAt), '확인일')
    if (t.status !== 'unknown') {
      needSource(t.sourceId, '전형')
      need(t.academicYear, '학년도')
      need(t.page, '쪽')
      need(t.elements && t.recruits, '전형요소나 모집인원')
    }

    const { minimum: m } = t
    if (m.status === 'unknown') need(!m.rule && !m.text, '확인하지 못한 최저에 값이 있음')
    else need(m.text && m.page, '최저 원문이나 쪽')
    need((m.status === 'confirmed') === (m.rule !== null), '최저 상태와 규칙이 맞지 않음')
    if (m.rule) {
      const { pool, count, sumMax, eachMax, required, inquiry } = m.rule
      need((sumMax === undefined) !== (eachMax === undefined), '최저 합과 각각 중 하나만 써야 함')
      need(required.every(area => pool.includes(area)) && required.length <= count, '최저 필수 영역')
      need(count >= 1 && count <= pool.length, '최저 영역 수')
      need(pool.includes('탐구') === (inquiry === 'best1'), '최저 탐구 방식')
    }

    if (t.type === '교과' && t.status === 'confirmed') need(t.subjects?.text && t.subjects.page, '반영 교과')
    if (t.result) {
      needSource(t.result.sourceId, '입결')
      need(t.result.page && t.result.academicYear && t.result.gradeScale && t.result.basis, '입결의 쪽, 학년도, 등급제, 산출 기준')
      need(t.result.cut70 ?? t.result.average, '입결 값')
    }
    return gaps
  })
}
