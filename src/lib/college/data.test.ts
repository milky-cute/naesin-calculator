import { describe, expect, test } from 'vitest'
import { admissions, EXTRA_COURSE_TRACKS, extraCoursesOf, findProvenanceGaps, findUniversity, tracksOf, universities, type Admissions, type Track } from './data'

const track = (id: string) => admissions.tracks.find(t => t.id === id)!

describe('출처 검사', () => {
  test('조사한 자료에 출처 없는 확정값이 없다', () => {
    expect(findProvenanceGaps(admissions)).toEqual([])
  })

  const broken = (edit: (t: Track, a: Admissions) => void) => {
    const copy = structuredClone(admissions)
    edit(copy.tracks.find(t => t.id === 'khu-1')!, copy)
    return findProvenanceGaps(copy)
  }
  test.each<[string, (t: Track, a: Admissions) => void]>([
    ['시행계획 주소', (t, a) => (a.sources[t.sourceId!].url = '')],
    ['시행계획 확인일', (t, a) => (a.sources[t.sourceId!].checkedAt = '')],
    ['없는 출처', t => (t.sourceId = 'nowhere')],
    ['입결 출처의 학년도', (t, a) => (a.sources[t.result!.sourceId].academicYear = null as never)],
    ['입결 쪽', t => (t.result!.page = null as never)],
    ['전형 쪽', t => (t.page = null)],
    ['전형 학년도', t => (t.academicYear = null as never)],
    ['전형 확인일', t => (t.checkedAt = '')],
    ['최저 쪽', t => (t.minimum.page = null)],
    ['최저 원문', t => (t.minimum.text = null)],
    ['반영 교과 쪽', t => (t.subjects!.page = null as never)],
    ['확인하지 못한 최저에 규칙이 있음', t => (t.minimum.status = 'unknown')],
    ['합과 각각을 함께 씀', t => (t.minimum.rule!.eachMax = 3)],
    ['필수 영역이 고를 영역에 없음', t => (t.minimum.rule!.required = ['사회탐구'])],
  ])('빠지면 잡는다: %s', (_, edit) => {
    const gaps = broken(edit)
    expect(gaps).not.toEqual([])
    expect(gaps[0]).toContain('khu')
  })
})

describe('조사 자료', () => {
  test('대학 id가 겹치지 않고 모든 전형의 대학이 목록에 있다', () => {
    expect(new Set(universities.map(u => u.id)).size).toBe(universities.length)
    expect(new Set(admissions.tracks.map(t => t.id)).size).toBe(admissions.tracks.length)
    expect(admissions.tracks.filter(t => !findUniversity(t.universityId))).toEqual([])
    expect(universities.filter(u => !u.name || !u.region)).toEqual([])
  })

  test('주소는 http로 시작하거나 비어 있다', () => {
    const urls = universities.flatMap(u => [u.homepageUrl, u.admissionUrl])
    expect(urls.filter(u => u !== null && !/^https?:\/\//.test(u))).toEqual([])
  })

  test('서울대 수시는 최저가 없고 KAIST와 GIST는 확인이 필요하다', () => {
    const minimums = (id: string) => [...new Set(tracksOf(id).map(t => t.minimum.status))]
    expect(minimums('snu')).toEqual(['none'])
    expect(minimums('kaist')).toEqual(['unknown'])
    expect(minimums('gist')).toEqual(['unknown'])
    expect(tracksOf('ajou')).toEqual([])
  })

  test('한국사를 따로 반영하는 전형', () => {
    expect(extraCoursesOf('khu-1')).toEqual(['한국사'])
    expect(extraCoursesOf('khu-4')).toEqual(['한국사'])
    expect(extraCoursesOf('cau-1')).toEqual([])
    for (const id of EXTRA_COURSE_TRACKS) expect(track(id).subjects?.text).toContain('한국사')
  })
})

test('합격을 점치는 표현을 쓰지 않는다', () => {
  const files = import.meta.glob(['/src/**/*.{ts,tsx,json}', '!/src/**/*.test.ts'], { query: '?raw', import: 'default', eager: true })
  expect(Object.keys(files).length).toBeGreaterThan(20)
  expect(Object.entries(files).filter(([, text]) => /합격 ?(가능|확률)/.test(text as string)).map(([name]) => name)).toEqual([])
})
