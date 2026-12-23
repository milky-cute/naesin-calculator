import { tracksOf } from './lib/college/data'
import type {
  AppData,
  College,
  CollegeEntry,
  Course,
  CustomTrack,
  ExamArea,
  Goal,
  Grade5,
  Grades,
  Overrides,
  ScenarioId,
  SemesterId,
} from './lib/types'

export type Action =
  /** 만들자마자 펼칠 수 있게 id를 정해 넘길 수 있다 */
  | { type: 'addCourse'; semester: SemesterId; id?: string }
  | { type: 'updateCourse'; id: string; patch: Partial<Omit<Course, 'id'>> }
  | { type: 'removeCourse'; id: string }
  /** 같은 학기 안에서 한 칸 옮긴다 */
  | { type: 'moveCourse'; id: string; delta: -1 | 1 }
  | { type: 'setOverride'; scenario: ScenarioId; id: string; grade: Grade5 | null }
  | { type: 'setGoal'; patch: Partial<Goal> }
  | { type: 'addUniversity'; universityId: string }
  | { type: 'removeUniversity'; universityId: string }
  | { type: 'moveUniversity'; universityId: string; delta: -1 | 1 }
  | { type: 'setBasis'; basis: College['basis'] }
  | { type: 'setExam'; area: ExamArea; grade: number | null }
  | { type: 'toggleStar'; id: string }
  /** 만들자마자 상세 창을 열 수 있게 id를 정해 넘길 수 있다 */
  | { type: 'addCustomTrack'; universityId: string; id?: string }
  | { type: 'updateCustomTrack'; universityId: string; id: string; patch: Partial<Omit<CustomTrack, 'id'>> }
  | { type: 'removeCustomTrack'; universityId: string; id: string }
  | { type: 'replaceGrades'; grades: Grades }
  | { type: 'setCollege'; college: College }
  | { type: 'replace'; data: AppData }

function without(overrides: Overrides, id: string): Overrides {
  const { [id]: _, ...rest } = overrides
  return rest
}

const withCollege = (state: AppData, patch: Partial<College>): AppData => ({
  ...state,
  college: { ...state.college, ...patch },
})

const withCustom = (state: AppData, universityId: string, change: (custom: CustomTrack[]) => CustomTrack[]): AppData =>
  withCollege(state, {
    list: state.college.list.map(
      (e): CollegeEntry => (e.universityId === universityId ? { ...e, custom: change(e.custom) } : e),
    ),
  })

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'addCourse': {
      const course: Course = {
        id: action.id ?? crypto.randomUUID(),
        semester: action.semester,
        name: '',
        group: '기타',
        credits: 4,
        grade: null,
        rank: null,
        tieCount: null,
        headcount: null,
      }
      return { ...state, courses: [...state.courses, course] }
    }
    case 'updateCourse':
      return { ...state, courses: state.courses.map(c => (c.id === action.id ? { ...c, ...action.patch } : c)) }
    case 'removeCourse':
      return {
        ...state,
        courses: state.courses.filter(c => c.id !== action.id),
        scenarios: { A: without(state.scenarios.A, action.id), B: without(state.scenarios.B, action.id) },
      }
    case 'moveCourse': {
      const { courses } = state
      const from = courses.findIndex(c => c.id === action.id)
      if (from === -1) return state
      // 배열에는 다른 학기의 과목이 사이에 끼어 있을 수 있다
      let to = from + action.delta
      while (courses[to] && courses[to].semester !== courses[from].semester) to += action.delta
      if (!courses[to]) return state
      return { ...state, courses: courses.with(from, courses[to]).with(to, courses[from]) }
    }
    case 'setOverride': {
      const current = state.scenarios[action.scenario]
      const next = action.grade === null ? without(current, action.id) : { ...current, [action.id]: action.grade }
      return { ...state, scenarios: { ...state.scenarios, [action.scenario]: next } }
    }
    case 'setGoal':
      return { ...state, goal: { ...state.goal, ...action.patch } }
    case 'addUniversity': {
      const { list } = state.college
      if (list.some(e => e.universityId === action.universityId)) return state
      return withCollege(state, { list: [...list, { universityId: action.universityId, custom: [] }] })
    }
    case 'removeUniversity': {
      const { list, starred } = state.college
      const custom = list.find(e => e.universityId === action.universityId)?.custom ?? []
      const gone = new Set([...tracksOf(action.universityId), ...custom].map(t => t.id))
      return withCollege(state, {
        list: list.filter(e => e.universityId !== action.universityId),
        starred: starred.filter(id => !gone.has(id)),
      })
    }
    case 'toggleStar': {
      const { starred } = state.college
      return withCollege(state, {
        starred: starred.includes(action.id) ? starred.filter(id => id !== action.id) : [...starred, action.id],
      })
    }
    case 'moveUniversity': {
      const { list } = state.college
      const from = list.findIndex(e => e.universityId === action.universityId)
      const to = from + action.delta
      if (from === -1 || to < 0 || to >= list.length) return state
      return withCollege(state, { list: list.with(from, list[to]).with(to, list[from]) })
    }
    case 'setBasis':
      return withCollege(state, { basis: action.basis })
    case 'setExam':
      return withCollege(state, { exam: { ...state.college.exam, [action.area]: action.grade } })
    case 'addCustomTrack': {
      const track: CustomTrack = {
        id: action.id ?? crypto.randomUUID(),
        unit: '',
        name: '',
        type: '교과',
        cut50: null,
        cut70: null,
        resultYear: null,
        minimumMemo: '',
      }
      return withCustom(state, action.universityId, custom => [...custom, track])
    }
    case 'updateCustomTrack':
      return withCustom(state, action.universityId, custom =>
        custom.map(t => (t.id === action.id ? { ...t, ...action.patch } : t)),
      )
    case 'removeCustomTrack': {
      const next = withCustom(state, action.universityId, custom => custom.filter(t => t.id !== action.id))
      return withCollege(next, { starred: next.college.starred.filter(id => id !== action.id) })
    }
    case 'replaceGrades':
      return { ...state, ...action.grades }
    case 'setCollege':
      return { ...state, college: action.college }
    case 'replace':
      return action.data
  }
}
