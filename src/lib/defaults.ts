import type { AppData, College, Course, SemesterId, SubjectGroup } from './types'

type Row = [name: string, group: SubjectGroup, credits: number, grade?: 'none']

const ROWS: Partial<Record<SemesterId, Row[]>> = {
  '1-1': [
    ['공통국어1', '국어', 4],
    ['공통영어1', '영어', 4],
    ['공통수학1', '수학', 4],
    ['통합사회1', '사회', 4],
    ['한국사1', '사회', 3],
    ['통합과학1', '과학', 4],
    ['과학탐구실험1', '과학', 1, 'none'],
    ['기술·가정', '기타', 3],
  ],
  '1-2': [
    ['공통국어2', '국어', 4],
    ['공통영어2', '영어', 4],
    ['공통수학2', '수학', 4],
    ['통합사회2', '사회', 4],
    ['한국사2', '사회', 3],
    ['통합과학2', '과학', 4],
    ['과학탐구실험2', '과학', 1, 'none'],
    ['정보', '기타', 3],
  ],
  '2-1': [
    ['독서와 작문', '국어', 4],
    ['영어Ⅰ', '영어', 4],
    ['대수', '수학', 4],
    ['확률과 통계', '수학', 4],
    ['물리학', '과학', 4],
    ['화학', '과학', 4],
    ['한문', '기타', 4],
  ],
  '2-2': [
    ['', '국어', 4],
    ['영어Ⅱ', '영어', 4],
    ['미적분Ⅰ', '수학', 4],
    ['역학과 에너지', '과학', 4],
    ['생명과학', '과학', 4],
    ['물질과 에너지', '과학', 4],
    ['지구과학', '과학', 4],
  ],
}

export function createEmptyCollege(): College {
  return {
    list: [],
    basis: 'auto',
    exam: { 국어: null, 수학: null, 영어: null, 사회탐구: null, 과학탐구: null, 한국사: null },
    starred: [],
  }
}

export function createDefaultData(): AppData {
  const courses = Object.entries(ROWS).flatMap(([semester, rows]) =>
    rows.map(([name, group, credits, grade], i): Course => ({
      id: `default-${semester}-${i + 1}`,
      semester: semester as SemesterId,
      name,
      group,
      credits,
      grade: grade ?? null,
      rank: null,
      tieCount: null,
      headcount: null,
    })),
  )
  return {
    version: 2,
    courses,
    scenarios: { A: {}, B: {} },
    goal: { target: null, thirdYearCredits: null },
    college: createEmptyCollege(),
  }
}
