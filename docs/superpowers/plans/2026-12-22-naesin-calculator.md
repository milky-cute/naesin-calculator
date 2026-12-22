# 내신 등급 계산기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 고등학생이 성적을 브라우저에만 저장하며 평균, 추이, 예측, 목표, 9등급 환산을 보는 한 페이지 웹앱을 만들어 GitHub Pages에 올린다.

**Architecture:** 계산은 `src/lib/`의 순수 함수로 두고 테스트를 먼저 쓴다. 화면 상태는 `src/state.ts`의 reducer 하나가 관리하고, `App`이 바뀐 상태를 localStorage에 저장한다. 배포는 Node 스크립트가 빌드 결과를 `gh-pages` 브랜치에 커밋하고 push한다.

**Tech Stack:** Vite 8, React 19, TypeScript 7(strict), Vitest 5, html-to-image 2, pretendard 1.3.9, Node 24

**Spec:** `docs/superpowers/specs/2026-12-22-naesin-calculator-design.md`

## Global Constraints

- 작업은 프로젝트 폴더 안에서만 한다. `05_projects`는 읽지도 쓰지도 않는다.
- 저장이 막히면 우회하지 않고 멈춰 이유를 알린다.
- 의존성: `react`, `react-dom`, `html-to-image`, `pretendard` / 개발용 `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `@types/react`, `@types/react-dom`. 그 밖의 추가는 먼저 묻는다.
- CDN과 외부 요청 없음. Vite `base`는 `/naesin-calculator/`.
- localStorage 키는 `naesin-calculator:`로 시작한다. `localStorage.clear()`는 쓰지 않는다.
- 실제 학생의 성적, 이름, 성적표 이미지를 넣지 않는다. 테스트는 가상 값만 쓴다.
- git 이메일은 `201289323+milky-cute@users.noreply.github.com`.
- 내부 계산은 반올림하지 않는다. 표시할 때만 소수 둘째 자리.
- 배제할 스타일: 보라색 그라데이션, 반투명 유리 효과, 이모지 남발, 진한 그림자, 의미 없는 애니메이션, 모든 내용을 똑같은 카드에 담는 구성.
- 구현 중 들어온 디자인 요청은 적어 두고 Task 9에서 한 번에 반영한다.
- 같은 오류를 두 번 고쳐도 해결되지 않으면 멈추고 묻는다.
- Task가 끝날 때마다 "✅ 완료한 것 + 확인한 근거"를 한국어로 짧게 보고한다.

## Review Focus

1. 같은 사이트를 두 탭에서 열고 번갈아 고침 → 나중 탭이 앞 탭의 성적을 지우지 않고, 받은 변경을 다시 저장하지도 않는다. (Task 6)
2. 버전은 맞지만 값이 이상한 JSON(학점 0, 등급 6, 중복 id) → 거절하고 기존 성적을 둔다. (Task 5)
3. 학점 칸을 비우거나 소수를 넣음 → 평균이 NaN이 되지 않고 이전 값을 유지한다. (Task 5)
4. 수강자 3명처럼 작은 과목 → 1등급 인원이 0명이어도 오류 없이 등급을 낸다. (Task 2)
5. 시나리오가 없는 과목이나 "등급 없음"으로 바뀐 과목을 가리킴 → 무시하고 계산한다. (Task 4)

## File Structure

- `src/lib/types.ts` — 설계 4절의 타입
- `src/lib/defaults.ts` — 기본 과목, 빈 `AppData`
- `src/lib/average.ts` — 학점 합, 평균, 과목 조합
- `src/lib/rankGrade.ts` — 석차 → 5·9등급
- `src/lib/nineGrade.ts` — 9등급 환산 두 방법
- `src/lib/goal.ts` — 남은 학점, 목표 역산
- `src/lib/scenario.ts` — 시나리오 적용과 비교
- `src/lib/trend.ts` — 학기별 점, 기울기, 판정
- `src/lib/storage.ts` — 키, 검증, 읽기, 쓰기, 초기화
- `src/lib/autosave.ts` — 자동 저장, 다른 탭에서 받은 값은 다시 저장하지 않음
- `src/lib/format.ts` — 화면용 숫자 표시
- `src/lib/testCourse.ts` — 테스트용 가상 과목 도우미 (화면 코드에서는 쓰지 않음)
- 위 파일의 테스트는 같은 폴더의 `*.test.ts`
- `src/state.ts` — reducer
- `src/App.tsx`, `src/main.tsx`, `src/styles.css`
- `src/components/` — 구역별 화면
- `scripts/emails.mjs`, `scripts/deploy.mjs` — 커밋 이메일 검사, 배포

---

### Task 1: 뼈대, 기본 과목, 평균

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `public/.nojekyll`, `src/main.tsx`, `src/App.tsx`
- Create: `src/lib/types.ts`, `src/lib/defaults.ts`, `src/lib/average.ts`, `src/lib/format.ts`
- Test: `src/lib/testCourse.ts`, `src/lib/average.test.ts`, `src/lib/defaults.test.ts`

**Interfaces (Produces):**
- `types.ts`: `SemesterId`, `SubjectGroup`, `Grade5`, `GradeValue`, `Course`, `ScenarioId = 'A' | 'B'`, `Overrides = Record<string, Grade5>`, `Goal = { target: number | null; thirdYearCredits: number | null }`, `AppData = { version: 1; courses: Course[]; scenarios: Record<ScenarioId, Overrides>; goal: Goal }`, `SEMESTERS: readonly SemesterId[]`
- `defaults.ts`: `createDefaultData(): AppData`
- `average.ts`: `SetId = 'all' | 'kem' | 'kems' | 'ms'`, `SETS: Record<SetId, { label: string; groups: SubjectGroup[] | null }>` (`null`은 전 과목), `isGraded(c: Course): c is Course & { grade: Grade5 }`, `totals(courses: Course[]): { credits: number; points: number }` (등급 있는 과목만), `average(courses: Course[], set?: SetId): number | null`
- `format.ts`: `formatAverage(n: number | null): string` (`null`이면 `–`), `formatDiff(n: number | null): string` (부호 포함 소수 둘째 자리)

- [ ] **Step 1: 뼈대를 만든다**

`git config user.name milky-cute`로 이 저장소의 이름을 설정한다.
Global Constraints의 의존성만 설치한다. `tsconfig.json`은 `strict: true`, `noEmit: true`.
스크립트: `dev`=`vite`, `test`=`vitest run`, `typecheck`=`tsc`, `build`=`tsc && vite build`, `preview`=`vite preview`, `deploy`=`node scripts/deploy.mjs`.
`.gitignore`는 `node_modules`, `dist`. `index.html`은 `lang="ko"`, 제목 "내신 계산기".

- [ ] **Step 2: 문서를 첫 커밋으로 남긴다**

```bash
git add docs && git commit -m "docs: 설계와 구현 계획"
git log -1 --format='%ae %ce'
```
Expected: 두 주소 모두 noreply

- [ ] **Step 3: 실패하는 테스트를 쓴다**

`src/lib/testCourse.ts`에 `makeCourse(partial: Partial<Course>): Course`를 두고 이후 Task의 테스트도 함께 쓴다.
`average.test.ts`:

```ts
const sample = [
  makeCourse({ group: '국어', credits: 4, grade: 1 }),
  makeCourse({ group: '수학', credits: 4, grade: 2 }),
  makeCourse({ group: '과학', credits: 3, grade: 1 }),
]
expect(average(sample)).toBe(15 / 11)
expect(average(sample, 'kem')).toBe(12 / 8)
expect(average(sample, 'ms')).toBe(11 / 7)
expect(average([...sample, makeCourse({ grade: null }), makeCourse({ grade: 'none' })])).toBe(15 / 11)
expect(average([])).toBeNull()
expect(formatAverage(15 / 11)).toBe('1.36')
expect(formatAverage(null)).toBe('–')
```

`defaults.test.ts`:

```ts
const { courses } = createDefaultData()
const count = (s: SemesterId) => courses.filter(c => c.semester === s).length
expect(SEMESTERS.map(count)).toEqual([8, 8, 7, 7, 0, 0])
expect(courses.filter(c => c.grade === 'none').map(c => c.name)).toEqual(['과학탐구실험1', '과학탐구실험2'])
expect(courses.every(c => c.grade === null || c.grade === 'none')).toBe(true)
expect(courses.filter(c => c.name === '')).toMatchObject([{ semester: '2-2', group: '국어', credits: 4 }])
expect(courses.filter(c => ['한국사1', '한국사2'].includes(c.name)).every(c => c.group === '사회')).toBe(true)
expect(new Set(courses.map(c => c.id)).size).toBe(30)
```

- [ ] **Step 4: 실패를 확인한다** — Run: `npm test` / Expected: 모듈을 찾지 못해 FAIL

- [ ] **Step 5: 구현한다**

기본 과목(학점):
- 1-1: 공통국어1(4) 공통영어1(4) 공통수학1(4) 통합사회1(4) 한국사1(3) 통합과학1(4) 과학탐구실험1(1, 등급 없음) 기술·가정(3)
- 1-2: 공통국어2(4) 공통영어2(4) 공통수학2(4) 통합사회2(4) 한국사2(3) 통합과학2(4) 과학탐구실험2(1, 등급 없음) 정보(3)
- 2-1: 독서와 작문(4) 영어Ⅰ(4) 대수(4) 확률과 통계(4) 물리학(4) 화학(4) 한문(4)
- 2-2: 이름 없는 국어 과목(4) 영어Ⅱ(4) 미적분Ⅰ(4) 역학과 에너지(4) 생명과학(4) 물질과 에너지(4) 지구과학(4)

한국사는 사회, 기술·가정/정보/한문은 기타. 조합: `kem` 국영수, `kems` 국영수과, `ms` 수학·과학.

- [ ] **Step 6: 통과와 빌드를 확인한다** — Run: `npm test`와 `npm run build`를 동시에 / Expected: PASS, `dist/index.html`의 경로가 `/naesin-calculator/`로 시작

- [ ] **Step 7: 커밋** — `feat: 뼈대와 평균 계산`

---

### Task 2: 석차 등급과 9등급 환산

**Files:**
- Create: `src/lib/rankGrade.ts`, `src/lib/nineGrade.ts`
- Test: `src/lib/rankGrade.test.ts`, `src/lib/nineGrade.test.ts`

**Interfaces:**
- Consumes: `Course`, `isGraded`
- Produces: `CUTS5 = [10, 34, 66, 90, 100]`, `CUTS9 = [4, 11, 23, 40, 60, 77, 89, 96, 100]`
- `gradeFromRank(input: { rank: number; tieCount: number | null; headcount: number }, cuts: readonly number[]): number | null` (`null`은 잘못된 입력)
- `rankStatus(c: Course): 'empty' | 'incomplete' | 'invalid' | 'ok'` (`empty`는 석차·동점자·수강자가 모두 빔, `incomplete`는 석차나 수강자 수가 빔)
- `nineByRank(courses: Course[]): { average: number | null; used: number; excluded: number }`
- `nineByAverage(avg: number | null): { kind: 'none' } | { kind: 'outOfRange' } | { kind: 'ok'; value: number }`

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```ts
const g5 = (rank: number, tieCount: number | null, headcount = 200) => gradeFromRank({ rank, tieCount, headcount }, CUTS5)
expect([g5(20, 1), g5(21, 1), g5(18, 5), g5(18, 6), g5(20, null)]).toEqual([1, 2, 1, 2, 1])
const g9 = (rank: number) => gradeFromRank({ rank, tieCount: 1, headcount: 200 }, CUTS9)
expect([g9(8), g9(9), g9(200)]).toEqual([1, 2, 9])
// 작은 과목: 누적 인원 0, 1, 2, 3, 3
expect([g5(1, 1, 3), g5(2, 1, 3), g5(3, 1, 3)]).toEqual([2, 3, 4])
// 잘못된 입력
expect([g5(201, 1), g5(199, 3), g5(0, 1), g5(1.5, 1), g5(1, 0)]).toEqual([null, null, null, null, null])

const status = (rank: number | null, tieCount: number | null, headcount: number | null) => rankStatus(makeCourse({ rank, tieCount, headcount }))
expect([status(null, null, null), status(5, null, null), status(201, 1, 200), status(20, null, 200)])
  .toEqual(['empty', 'incomplete', 'invalid', 'ok'])
```

`nineGrade.test.ts`:

```ts
expect(nineByAverage(1.375)).toMatchObject({ kind: 'ok', value: expect.closeTo(2.105, 3) })
expect(nineByAverage(1)).toEqual({ kind: 'ok', value: 1.39 })
expect(nineByAverage(3)).toEqual({ kind: 'ok', value: 4.75 })
expect(nineByAverage(3.01)).toEqual({ kind: 'outOfRange' })
expect(nineByAverage(null)).toEqual({ kind: 'none' })
```

`nineByRank`는 수강자 200명 과목으로 확인한다. (4학점, 1등급, 8등), (2학점, 1등급, 9등), (4학점, 2등급, 석차 없음), (4학점, 미입력, 1등) → `{ average: 8 / 6, used: 2, excluded: 1 }`. 등급이 없는 과목은 제외 수에도 넣지 않는다.

- [ ] **Step 2: 실패를 확인한다** — Run: `npm test` / Expected: 새 테스트 FAIL

- [ ] **Step 3: 구현한다**

중간석차 비교는 소수 오차가 없게 정수로 한다: `(2 * rank + ties - 1) * 50 <= cut * headcount`.
환산표 x = 합 ÷ 12, 합 12부터 36까지:
1.39, 1.53, 1.73, 1.87, 2.03, 2.18, 2.31, 2.45, 2.61, 2.73, 2.88, 3.00, 3.16, 3.28, 3.41, 3.54, 3.68, 3.80, 3.95, 4.08, 4.21, 4.34, 4.48, 4.61, 4.75

- [ ] **Step 4: 통과를 확인한다** — Run: `npm test` / Expected: PASS

- [ ] **Step 5: 커밋** — `feat: 석차 등급과 9등급 환산`

---

### Task 3: 목표 역산과 3학년 학점

**Files:**
- Create: `src/lib/goal.ts`
- Test: `src/lib/goal.test.ts`

**Interfaces:**
- Consumes: `Course`, `Goal`, `isGraded`, `totals`
- Produces: `earlyRemaining(courses: Course[]): number` (1·2학년 미입력 학점 합)
- `thirdYearRemaining(courses: Course[], expected: number | null): { credits: number; missing: boolean }`
- `requiredAverage(input: { credits: number; points: number; remaining: number; target: number }): { kind: 'noRemaining' } | { kind: 'impossible' | 'secured' | 'ok'; value: number }`
- `solveGoal(courses: Course[], goal: Goal): { early: number; third: number; thirdMissing: boolean; result: ReturnType<typeof requiredAverage> | null }` (`goal.target`이 `null`이면 `result`는 `null`)

- [ ] **Step 1: 실패하는 테스트를 쓴다**

`y3(credits, grade)`는 `3-1` 과목을 만드는 도우미다.

```ts
// 사용자가 정한 세 예시
expect(thirdYearRemaining([y3(28, 2)], 56)).toEqual({ credits: 28, missing: false })
expect(thirdYearRemaining([y3(28, null)], 56)).toEqual({ credits: 56, missing: false })
expect(thirdYearRemaining([y3(28, null)], null)).toEqual({ credits: 28, missing: false })
// 표의 합이 예상보다 큼
expect(thirdYearRemaining([y3(28, null)], 20).credits).toBe(28)
// 등급 없음은 학점 합에서 제외
expect(thirdYearRemaining([y3(28, 2), y3(2, 'none')], 56).credits).toBe(28)
expect(thirdYearRemaining([y3(28, 2), y3(2, 'none')], 20).credits).toBe(0)
// 3학년이 빠진 계산
expect(thirdYearRemaining([], null)).toEqual({ credits: 0, missing: true })
expect(thirdYearRemaining([y3(2, 'none')], null)).toEqual({ credits: 0, missing: true })
expect(thirdYearRemaining([y3(28, 2)], null)).toEqual({ credits: 0, missing: false })

const base = { credits: 50, points: 80, remaining: 25 }
expect(requiredAverage({ ...base, target: 1.5 })).toEqual({ kind: 'ok', value: expect.closeTo(1.3, 9) })
expect(requiredAverage({ ...base, target: 1.4 }).kind).toBe('ok')         // 정확히 1
expect(requiredAverage({ ...base, target: 205 / 75 }).kind).toBe('ok')    // 정확히 5
expect(requiredAverage({ ...base, target: 1.3 }).kind).toBe('impossible')
expect(requiredAverage({ ...base, target: 3 }).kind).toBe('secured')
expect(requiredAverage({ ...base, remaining: 0, target: 1.5 })).toEqual({ kind: 'noRemaining' })
```

`solveGoal`: 1학년 4학점 1등급, 2학년 4학점 미입력, 예상 56이면 `early` 4, `third` 56.

미입력 과목에 등급을 넣으면 남은 학점이 준다:

```ts
const target = makeCourse({ id: 'x', semester: '2-1', credits: 4, grade: null })
const others = [makeCourse({ semester: '1-1', credits: 4, grade: 1 }), makeCourse({ semester: '2-2', credits: 3, grade: null })]
const goal = { target: 1.5, thirdYearCredits: null }
const before = solveGoal([target, ...others], goal).early
const after = solveGoal([{ ...target, grade: 2 }, ...others], goal).early
expect(before).toBe(7)
expect(before - after).toBe(4)
```

- [ ] **Step 2: 실패를 확인한다** — Run: `npm test` / Expected: 새 테스트 FAIL
- [ ] **Step 3: 구현한다** — 1과 5의 경계에는 `1e-9` 여유를 둔다.
- [ ] **Step 4: 통과를 확인한다** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `feat: 목표 역산과 3학년 학점`

---

### Task 4: 예측과 추이

**Files:**
- Create: `src/lib/scenario.ts`, `src/lib/trend.ts`
- Test: `src/lib/scenario.test.ts`, `src/lib/trend.test.ts`

**Interfaces:**
- Consumes: `Course`, `Overrides`, `SetId`, `average`, `SEMESTERS`
- Produces: `applyScenario(courses: Course[], overrides: Overrides): Course[]`
- `compareScenarios(courses: Course[], scenarios: Record<ScenarioId, Overrides>): Record<SetId, { current: number | null; a: number | null; b: number | null; aDiff: number | null; bDiff: number | null; abDiff: number | null }>` (`abDiff`는 B−A)
- `trendPoints(courses: Course[], set: SetId): { x: number; y: number }[]` (x는 1~6, 빈 학기는 점 없음)
- `trendVerdict(points: { x: number; y: number }[]): '상승' | '하락' | '유지' | null`

- [ ] **Step 1: 실패하는 테스트를 쓴다**

Task 1의 `sample`에 id `k`, `m`, `s`를 붙여 쓴다.

```ts
const before = structuredClone(sample)
const r = compareScenarios(sample, { A: { m: 1 }, B: { m: 3 } })
expect(r.all).toMatchObject({ current: 15 / 11, a: 1, b: 19 / 11 })
expect(r.all.aDiff).toBeCloseTo(-4 / 11, 9)
expect(r.all.abDiff).toBeCloseTo(8 / 11, 9)
expect(sample).toEqual(before)
// 미입력 과목에 예상 등급, 없는 id와 등급 없음은 무시
expect(applyScenario([makeCourse({ id: 'u', grade: null })], { u: 2 })[0].grade).toBe(2)
expect(applyScenario([makeCourse({ id: 'n', grade: 'none' })], { n: 1, gone: 1 })).toMatchObject([{ id: 'n', grade: 'none' }])

const p = (...v: [number, number][]) => v.map(([x, y]) => ({ x, y }))
expect(trendVerdict(p([1, 2], [2, 1.95]))).toBe('상승')
expect(trendVerdict(p([1, 1.95], [2, 2]))).toBe('하락')
expect(trendVerdict(p([1, 2], [3, 1.92]))).toBe('유지')   // 빈 학기를 간격으로 셈
expect(trendVerdict(p([1, 2]))).toBeNull()
```

`trendPoints`: 1-1에 2등급, 2-1에 1등급만 있으면 `[{ x: 1, y: 2 }, { x: 3, y: 1 }]`.

- [ ] **Step 2: 실패를 확인한다** — Run: `npm test` / Expected: 새 테스트 FAIL
- [ ] **Step 3: 구현한다** — 기울기는 최소제곱법, ±0.05 비교에 `1e-9` 여유.
- [ ] **Step 4: 통과를 확인한다** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `feat: 예측 비교와 추이 판정`

---

### Task 5: 저장과 상태

**Files:**
- Create: `src/lib/storage.ts`, `src/state.ts`
- Test: `src/lib/storage.test.ts`, `src/state.test.ts`

**Interfaces:**
- Consumes: `AppData`, `createDefaultData`
- Produces (`storage.ts`): `PREFIX = 'naesin-calculator:'`, `DATA_KEY`, `THEME_KEY`
- `parseData(text: string): { ok: true; data: AppData } | { ok: false; reason: string }`
- `loadData(s: Storage): { kind: 'ok'; data: AppData } | { kind: 'empty' } | { kind: 'corrupt'; reason: string } | { kind: 'unavailable' }`
- `saveData(s: Storage, data: AppData): boolean`, `clearOwnKeys(s: Storage): void`
- `parseInteger(text: string, min: number): number | null`
- Produces (`state.ts`): `reducer(state: AppData, action: Action): AppData`

```ts
type Action =
  | { type: 'addCourse'; semester: SemesterId }          // 이름 '', 기타, 4학점, 미입력
  | { type: 'updateCourse'; id: string; patch: Partial<Omit<Course, 'id'>> }
  | { type: 'removeCourse'; id: string }
  | { type: 'setOverride'; scenario: ScenarioId; id: string; grade: Grade5 | null }
  | { type: 'setGoal'; patch: Partial<Goal> }
  | { type: 'replace'; data: AppData }
```

- [ ] **Step 1: 실패하는 테스트를 쓴다**

`Map`으로 만든 가짜 `Storage`를 쓴다.

- 저장 후 읽으면 같은 데이터: `loadData` 결과가 `{ kind: 'ok', data }`와 `toEqual`
- `parseData(JSON.stringify(data))`도 같은 데이터
- 거절(`ok: false`): `'{'`, `version: 2`, `credits: 0`, `credits: 1.5`, `grade: 6`, `semester: '4-1'`, 중복 id, `courses` 없음, `goal.target: 'x'`
- 깨진 저장 값이면 `kind: 'corrupt'`이고 저장소의 글자는 그대로다
- `getItem`이 예외를 던지면 `unavailable`, `setItem`이 예외를 던지면 `saveData`는 `false`
- `clearOwnKeys`: `naesin-calculator:data`, `naesin-calculator:theme`, `other-site`가 있으면 `other-site`만 남는다
- `parseInteger(…, 1)`: `'4'`→4, `''`·`'0'`·`'1.5'`·`'-1'`·`'abc'`→`null` / `parseInteger('0', 0)`→0
- `removeCourse`는 시나리오 A와 B에서도 그 id를 뺀다
- `setOverride`에 `grade: null`이면 그 id가 빠지고 `courses`는 같은 참조다

- [ ] **Step 2: 실패를 확인한다** — Run: `npm test` / Expected: 새 테스트 FAIL
- [ ] **Step 3: 구현한다** — `reason`은 화면에 그대로 보여줄 한국어 문장으로 쓴다.
- [ ] **Step 4: 통과를 확인한다** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `feat: 저장과 상태 관리`

---

### Task 6: 요약과 성적 입력 화면

**Files:**
- Modify: `src/main.tsx`, `src/App.tsx`
- Create: `src/lib/autosave.ts`
- Test: `src/lib/autosave.test.ts`
- Create: `src/styles.css`, `src/components/Summary.tsx`, `CourseList.tsx`, `CourseRow.tsx`, `ThemeToggle.tsx`, `ConfirmDialog.tsx` (모두 `src/components/`)

**Interfaces:**
- Consumes: Task 1, 2, 5
- Produces: `App`은 `data: AppData`와 `dispatch: Dispatch<Action>`을 props로 내려준다. 구역 id는 `summary`, `input`, `trend`, `plan`, `nine`.
- `autosave.ts`: `createAutosave(s: Storage, synced: AppData | null): { save(data: AppData): 'skipped' | 'saved' | 'failed'; receive(text: string): AppData | null }`. `synced`는 저장소와 이미 같은 데이터다. `receive`는 받은 글자를 검증해 돌려주고, 그 객체를 `save`에 넘기면 `skipped`가 된다.
- `ConfirmDialog` props: `{ open: boolean; title: string; body: string; confirmLabel: string; onConfirm(): void; onCancel(): void }`, `<dialog>`로 만든다.

- [ ] **Step 1: 자동 저장 테스트를 먼저 쓰고, App과 자동 저장을 만든다**

`autosave.test.ts`는 저장소 하나를 함께 쓰는 가짜 탭 둘로 확인한다. 한 탭의 `setItem`은 다른 탭의 `receive`를 부르고, 받은 값은 앱처럼 곧바로 그 탭의 `save`에 넘긴다.

- 탭 1과 2에서 번갈아 네 번 고치면 `setItem`은 정확히 4번이고, 두 탭의 마지막 데이터가 같으며 네 변경이 모두 남는다
- 처음 읽은 데이터를 그대로 `save`하면 `skipped`
- 받은 값을 이 탭에서 다시 고치면 `saved`
- 깨진 글자를 받으면 `receive`는 `null`이고 저장하지 않는다
- `setItem`이 예외를 던지면 `failed`

Run: `npm test` / Expected: 구현 전 FAIL, 구현 후 PASS

`main.tsx`에서 `pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css`를 가져온다. 글꼴 이름은 `'Pretendard Variable'`.
`loadData`가 `corrupt`면 이유를 알리고 자동 저장을 멈춘다. 초기화하거나 불러오면 다시 저장한다. `unavailable`이거나 `saveData`가 `false`면 "저장되지 않습니다"를 화면에 띄운다.
다른 탭의 변경은 `storage` 이벤트에서 `DATA_KEY`일 때 `receive` 후 `replace`로 화면에만 반영한다. 받은 변경은 다시 저장하지 않는다.

- [ ] **Step 2: 요약과 입력을 만든다**

- 입력은 학기 탭으로 나눈다. 과목 행: 과목명, 교과군, 학점, 등급 버튼 `1~5`와 `없음`, 접히는 석차 입력, 삭제. 선택한 등급을 다시 누르면 미입력으로 돌아간다. 학기 평균도 보여준다.
- 이름이 빈 과목의 안내 문구는 "과목명을 입력하세요".
- 학점 칸은 입력 중인 글자를 따로 들고 있다가 `parseInteger(글자, 1)`이 값을 줄 때만 저장한다. 칸을 벗어날 때 값이 잘못됐으면 이전 값으로 되돌린다.
- 석차 칸은 비우면 `null`이다. `rankStatus`가 `invalid`면 "석차와 동점자 수가 수강자 수보다 커요"를 보여준다. 계산한 등급이 입력과 다르면 "석차로는 N등급" 문구와 "적용" 버튼을 둔다.
- 과목 삭제는 확인창을 거친다.

- [ ] **Step 3: 브라우저에서 확인한다** — Run: `npm run dev`

- 1-1의 세 과목을 가상 값 (4, 1) (4, 2) (3, 1)로 넣으면 전 과목 평균 1.36
- 새로고침해도 값이 그대로
- 탭 두 개를 열고 한쪽에서 고치면 다른 쪽에도 보이고, 다른 쪽에서 고쳐도 앞 변경이 남는다
- 두 탭에서 `Storage.prototype.setItem` 호출 수를 세면서 연달아 고친다. 호출 수의 합이 고친 횟수와 같고, 멈춘 뒤 2초 동안 늘지 않는다
- 학점 칸을 비웠다 벗어나면 이전 값이 돌아오고 평균에 NaN이 없다
- DevTools에서 `naesin-calculator:data`를 `{`로 바꾸고 새로고침하면 경고가 뜨고 값 `{`가 그대로 남는다

- [ ] **Step 4: 테스트와 빌드** — Run: `npm test`와 `npm run build`를 동시에 / Expected: 둘 다 성공
- [ ] **Step 5: 커밋** — `feat: 요약과 성적 입력 화면`

---

### Task 7: 추이, 예측·목표, 환산 화면

**Files:**
- Create: `src/components/TrendChart.tsx`, `ScenarioPanel.tsx`, `GoalPanel.tsx`, `NineGradePanel.tsx`
- Modify: `src/App.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: Task 2, 3, 4의 함수, `data`, `dispatch`

- [ ] **Step 1: 네 구역을 만든다**

- 추이: SVG `viewBox`로 그리고, 1등급이 위, 5등급이 아래다. 세 선은 실선+원, 긴 점선+사각형, 짧은 점선+삼각형에 이름표를 단다. 같은 값을 화면 낭독기용 표로도 넣는다. 판정이 `null`이면 "판정하려면 두 학기 이상 필요".
- 예측: 과목별로 현재, A, B 등급 선택. "등급 없음" 과목은 목록에 없다. 비교표에는 네 조합의 현재, A, B, A−현재, B−현재, B−A와 "좋아짐/나빠짐/같음".
- 목표: 입력 두 칸은 "목표 평균", "3학년 예상 학점"(설명: "3학년 전체 학점이에요. 등급 없는 과목은 빼고 적어 주세요.").
- 목표 평균은 1~5의 소수, 3학년 예상 학점은 `parseInteger(글자, 0)`으로 받는다. 비우면 `null`이고, 잘못된 값은 저장하지 않는다.
- 목표 결과 옆에 1·2학년과 3학년 남은 학점을 각각 보여준다. 1·2학년 값은 표의 미입력 과목 학점 합이고 고칠 수 없다. `thirdMissing`이면 "3학년이 빠진 계산"을 표시한다. 결과 문구는 "달성 불가", "이미 확보", "남은 학점이 없어요".
- 환산: 두 방법을 나란히 두고 각각 "공식 환산이 아닌 참고값". 석차 기준은 "N과목 제외". 평균 기준은 "환산 범위 밖", 출처, "원래 표는 고1 공통 12과목 단순평균 기준이라 이 계산과 다를 수 있어요."
- 출처 문구: "경기진학지도협의회 협력교 63개교 16,110명, 2025학년도 고1 공통 12과목 분석(블로그 재인용)"

- [ ] **Step 2: 브라우저에서 확인한다** — Run: `npm run dev`

- 3학년이 비어 있으면 "3학년이 빠진 계산"이 보인다
- 예상 56이면 3학년 남은 학점 56, 3-1에 28학점 과목을 추가하고 등급을 넣으면 28
- 예상을 비우고 그 과목을 미입력으로 바꾸면 28
- 1·2학년의 미입력 4학점 과목에 등급을 넣으면 1·2학년 남은 학점이 4 줄어든다
- 시나리오 A를 바꿔도 요약의 평균은 그대로
- 1-1 평균 2, 2-1 평균 1이면 그래프가 위로 가고 "상승"

- [ ] **Step 3: 테스트와 빌드** — Run: `npm test`와 `npm run build`를 동시에 / Expected: 둘 다 성공
- [ ] **Step 4: 커밋** — `feat: 추이, 예측, 목표, 환산 화면`

---

### Task 8: 내보내기, 불러오기, 초기화, PNG

**Files:**
- Create: `src/components/DataControls.tsx`
- Modify: `src/App.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `parseData`, `clearOwnKeys`, `createDefaultData`, `ConfirmDialog`, `#summary` 구역

- [ ] **Step 1: 버튼 네 개를 만든다**

- 내보내기: `naesin-YYYY-MM-DD.json`. 불러오기: `parseData`가 성공한 뒤에만 "지금 성적을 모두 바꿉니다" 확인창.
- 내보내기 버튼 옆 안내: "성적은 이 기기의 브라우저에만 저장돼요. 브라우저가 데이터를 지울 수 있으니 가끔 내보내기로 백업하세요. 다른 기기에서는 불러오기로 옮길 수 있어요."
- 초기화: 확인 후 `clearOwnKeys`를 부르고 기본 과목과 시스템 테마로 돌아간다. 다른 탭도 초기화된 값을 받도록 기본 데이터를 바로 저장한다.
- PNG: `html-to-image`의 `toPng`로 `#summary`만 저장한다. `pixelRatio: 2`, 바탕색은 현재 테마 색. 파일은 `naesin-summary.png`.
- PNG 저장이 5초를 넘거나 한글이 깨지면 `skipFonts: true`로 바꾼다. 실패하면 화면에 알린다.

- [ ] **Step 2: 브라우저에서 확인한다** — Run: `npm run dev`

- 내보내기 → 초기화 → 불러오기 후 평균과 시나리오가 처음과 같다
- `{"version":2}` 파일은 이유를 보여주고 성적이 그대로다
- `other-site` 키를 만들고 초기화하면 그 키는 남는다
- PNG를 열어 숫자와 한글이 화면과 같은지 라이트와 다크에서 본다

- [ ] **Step 3: 테스트와 빌드** — Run: `npm test`와 `npm run build`를 동시에 / Expected: 둘 다 성공
- [ ] **Step 4: 커밋** — `feat: 내보내기, 불러오기, 초기화, PNG 저장`

---

### Task 9: 디자인 마무리와 화면 점검

**Files:**
- Modify: `src/styles.css`, 필요한 `src/components/*.tsx`

- [ ] **Step 1: 모아 둔 디자인 요청과 설계 7절을 한 번에 반영한다**

색은 CSS 변수로 두고 라이트와 다크를 나눈다. 포인트 색은 청록 하나.

- [ ] **Step 2: 빌드한 화면을 점검한다** — Run: `npm run build && npm run preview`

375px은 같은 주소를 너비 375px `iframe`에 넣어 본다. 375/1440px × 라이트/다크 네 화면을 캡처하고 아래를 스크립트로 잰다.

- `document.documentElement.scrollWidth <= innerWidth`
- 모든 버튼, 입력칸, 선택칸, 링크의 터치 영역이 44×44px 이상
- 본문과 배경의 대비가 4.5:1 이상
- 네트워크 기록에 다른 주소로 간 요청 0개, 내려받은 폰트 조각은 전체의 일부

- [ ] **Step 3: 테스트와 빌드** — Run: `npm test`와 `npm run build`를 동시에 / Expected: 둘 다 성공
- [ ] **Step 4: 커밋하고 캡처를 보여준다** — `style: 디자인 마무리`

---

### Task 9-1: 등급 비교 막대 그래프 (디자인 확인 때 추가된 요청)

**Files:**
- Create: `src/lib/breakdown.ts`, `src/components/BreakdownChart.tsx`
- Test: `src/lib/breakdown.test.ts`
- Modify: `src/App.tsx`, `src/styles.css`

- [ ] 설계 5절 "등급 비교"의 계산을 테스트부터 쓰고 구현한다. 가상 값만 쓴다.
- [ ] 기존 디자인은 바꾸지 않고 성적 입력과 추이 사이에 구역을 넣는다. 상단 메뉴에 "비교"를 더한다.
- [ ] Task 9의 네 화면 측정을 다시 하고 캡처를 보여준다.

---

### Task 10: 배포 스크립트, README, 공개

**Files:**
- Create: `scripts/emails.mjs`, `scripts/deploy.mjs`, `README.md`
- Test: `scripts/emails.test.mjs`

**Interfaces:**
- Produces: `findBadEmails(log: string): string[]` (입력은 `git log --format='%h %ae %ce'`, noreply가 아닌 줄을 돌려준다)

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```js
const ok = '201289323+milky-cute@users.noreply.github.com'
expect(findBadEmails(`a1 ${ok} ${ok}`)).toEqual([])
expect(findBadEmails(`a1 ${ok} ${ok}\nb2 ${ok} me@example.com`)).toEqual([`b2 ${ok} me@example.com`])
expect(findBadEmails('')).toEqual([])
```

- [ ] **Step 2: 실패를 확인한다** — Run: `npm test` / Expected: 새 테스트 FAIL

- [ ] **Step 3: 두 스크립트를 구현한다**

`deploy.mjs`는 설계 8절의 1~6을 그 순서대로 실행하고, 실패하면 0이 아닌 코드로 끝난다.
`gh-pages` 커밋은 작업 폴더와 현재 브랜치를 바꾸지 않게 만든다: 임시 `GIT_INDEX_FILE`과 `--work-tree=dist`로 `git add -A -f`, `write-tree`, `commit-tree`(기존 `gh-pages`가 있으면 부모로), `update-ref`.
`--dry-run`은 이메일 목록을 보여주고 push 직전에 끝난다.

- [ ] **Step 4: README를 쓴다**

소개, 실행(`npm install`, `npm run dev`), 테스트, 배포(`npm run deploy`), 성적은 브라우저에만 저장된다는 점과 백업 방법, 폰트 라이선스(OFL).

- [ ] **Step 5: 커밋한 뒤 점검한다** — `feat: 배포 스크립트와 README`

- `npm run deploy -- --dry-run` / Expected: 테스트와 빌드 성공, `gh-pages`에 `index.html`과 `.nojekyll`, push 없음, 현재 브랜치 `main`
- 커밋하지 않은 파일이 있으면 1번에서 멈춘다
- `git log --all -p`에서 실제 성적, 이름, 개인 이메일이 없는지 본다

- [ ] **Step 6: 멈추고 묻는다 — GitHub 저장소 `milky-cute/naesin-calculator` 공개로 생성**
- [ ] **Step 7: 두 브랜치의 이메일 목록을 보여주고 묻는다 — 첫 push**
- [ ] **Step 8: 멈추고 묻는다 — `gh-pages` 브랜치로 Pages 공개**
- [ ] **Step 9: 배포 주소에서 확인한다**

`https://milky-cute.github.io/naesin-calculator/`에서 가상 값 입력, 새로고침 유지, 외부 요청 0개를 확인하고 설계 9절의 완료 기준을 하나씩 근거와 함께 보고한다.
