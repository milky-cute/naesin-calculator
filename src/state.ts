import type { AppData, Course, Goal, Grade5, Overrides, ScenarioId, SemesterId } from './lib/types'

export type Action =
  | { type: 'addCourse'; semester: SemesterId }
  | { type: 'updateCourse'; id: string; patch: Partial<Omit<Course, 'id'>> }
  | { type: 'removeCourse'; id: string }
  | { type: 'setOverride'; scenario: ScenarioId; id: string; grade: Grade5 | null }
  | { type: 'setGoal'; patch: Partial<Goal> }
  | { type: 'replace'; data: AppData }

function without(overrides: Overrides, id: string): Overrides {
  const { [id]: _, ...rest } = overrides
  return rest
}

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'addCourse': {
      const course: Course = {
        id: crypto.randomUUID(),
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
    case 'setOverride': {
      const current = state.scenarios[action.scenario]
      const next = action.grade === null ? without(current, action.id) : { ...current, [action.id]: action.grade }
      return { ...state, scenarios: { ...state.scenarios, [action.scenario]: next } }
    }
    case 'setGoal':
      return { ...state, goal: { ...state.goal, ...action.patch } }
    case 'replace':
      return action.data
  }
}
