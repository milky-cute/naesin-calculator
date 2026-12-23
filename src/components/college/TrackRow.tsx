import { resolveBasis } from '../../lib/college/basis'
import { compareTrack, myNineGrade, type Comparison, type MyNineGrade } from '../../lib/college/compare'
import { admissions, extraCoursesOf, type Minimum, type Result, type Track } from '../../lib/college/data'
import { evaluateMinimum } from '../../lib/college/minimum'
import { formatAverage, formatDiff } from '../../lib/format'
import type { AppData, College } from '../../lib/types'

const WHY: Record<Exclude<Extract<Comparison, { kind: 'notJudged' }>['why'], 'noMine'>, string> = {
  holistic: '서류와 면접의 영향이 커서 판정하지 않아요',
  averageOnly: '평균만 공개돼 판정하지 않아요',
  noResult: '입결 확인 필요',
  belowTable: '이 입결은 평균 기준 환산표의 범위보다 높아서 비교할 수 없어요. 석차 기준으로 확인해 주세요.',
}

const NO_GRADE: Record<Exclude<MyNineGrade['kind'], 'ok'>, string> = {
  noGrades: '반영 교과의 성적을 입력해 주세요',
  noRanks: '석차와 수강자 수를 넣은 과목이 없어요',
  outOfRange: '환산 범위 밖',
}

export function MyGrade({ mine }: { mine: MyNineGrade }) {
  if (mine.kind !== 'ok') return <>{NO_GRADE[mine.kind]}</>
  return (
    <>
      <b>{formatAverage(mine.value)}</b>
      {mine.excluded > 0 && <small>석차 없는 {mine.excluded}과목 제외</small>}
    </>
  )
}

export function ComparisonText({ comparison, noResult = WHY.noResult }: { comparison: Comparison; noResult?: string }) {
  if (comparison.kind === 'judged') {
    return (
      <>
        <b>{comparison.label}</b> <small>차이 {formatDiff(comparison.d)}</small>
      </>
    )
  }
  const { why } = comparison
  if (why === 'noMine') return <>내 환산값이 있어야 비교해요</>
  return <>{why === 'noResult' ? noResult : WHY[why]}</>
}

function ResultText({ result }: { result: Result | null }) {
  if (result === null) return <>확인 필요</>
  return (
    <>
      {result.cut70 === null ? (
        <b>평균 {formatAverage(result.average)}</b>
      ) : (
        <b>
          50% {formatAverage(result.cut50)}, 70% {formatAverage(result.cut70)}
        </b>
      )}
      <small>
        {result.academicYear}학년도 {result.gradeScale}등급제, {result.track}, {result.unit}
      </small>
    </>
  )
}

function MinimumText({ minimum, exam }: { minimum: Minimum; exam: College['exam'] }) {
  const result = evaluateMinimum(minimum, exam)
  switch (result.kind) {
    case 'none':
      return <>최저 없음</>
    case 'unknown':
      return <>확인 필요</>
    case 'needInput':
      return <>예상 등급 입력 필요: {result.areas.join(', ')}</>
    case 'met':
      return <b>충족</b>
    case 'unmet':
      return (
        <>
          <b>미충족 ({result.lacking}등급 부족)</b>
          <small>{result.reasons.join(', ')}</small>
        </>
      )
  }
}

function SourceLink({ id, page }: { id: string; page: number | null }) {
  const source = admissions.sources[id]
  return (
    <p>
      <a href={source.url} target="_blank" rel="noreferrer">
        {source.title}
      </a>{' '}
      <small>
        {source.publisher}, {source.academicYear}학년도, {page !== null && `PDF ${page}쪽, `}
        {source.checkedAt} 확인
      </small>
    </p>
  )
}

export function TrackRow({ track, data }: { track: Track; data: AppData }) {
  const { result, subjects, minimum } = track
  const { exam } = data.college
  const basis = resolveBasis(data.courses, data.college.basis)
  const mine = myNineGrade(data.courses, subjects, basis, extraCoursesOf(track.id))
  const comparison = compareTrack({
    type: track.type,
    cut70: result?.cut70 ?? null,
    average: result?.average ?? null,
    basis,
    mine,
  })
  const notes = [...track.notes, ...(subjects?.notes ?? []), ...minimum.notes, ...(result?.notes ?? [])]

  return (
    <li className="track" data-track={track.id}>
      <h4>
        {track.track}{' '}
        <small>
          {track.unit}
          {track.campus && ` ${track.campus}캠퍼스`}, {track.type}
          {track.recruits !== null && `, ${track.recruits}명`}
        </small>
      </h4>
      <dl className="facts">
        <div>
          <dt>입결</dt>
          <dd>
            <ResultText result={result} />
          </dd>
        </div>
        <div>
          <dt>내 환산값</dt>
          <dd>
            <MyGrade mine={mine} />
          </dd>
        </div>
        <div>
          <dt>비교</dt>
          <dd>
            <ComparisonText comparison={comparison} />
          </dd>
        </div>
        <div>
          <dt>수능 최저</dt>
          <dd>
            <MinimumText minimum={minimum} exam={exam} />
          </dd>
        </div>
      </dl>
      {subjects?.computable === false && <p className="caution">내 환산값의 과목이 실제 반영 방식과 다름</p>}
      <details>
        <summary>자세히</summary>
        <dl className="track-detail">
          <div>
            <dt>전형요소</dt>
            <dd>{track.elements ?? '확인 필요'}</dd>
          </div>
          <div>
            <dt>반영 교과</dt>
            <dd>{subjects?.text ?? '서류를 종합해서 평가해 정해진 반영 교과가 없어요. 내 환산값은 전 과목으로 구했어요.'}</dd>
          </div>
          <div>
            <dt>수능 최저 원문</dt>
            <dd>
              {minimum.text ?? '확인 필요'} {minimum.page !== null && <small>PDF {minimum.page}쪽</small>}
            </dd>
          </div>
          {result && (
            <div>
              <dt>입결 산출 기준</dt>
              <dd>{result.basis}</dd>
            </div>
          )}
          {notes.length > 0 && (
            <div>
              <dt>주의할 점</dt>
              <dd>
                <ul>
                  {notes.map(note => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          <div>
            <dt>출처</dt>
            <dd>
              {track.sourceId === null ? <p>2028학년도 원문 확인 필요</p> : <SourceLink id={track.sourceId} page={track.page} />}
              {result && <SourceLink id={result.sourceId} page={result.page} />}
            </dd>
          </div>
        </dl>
      </details>
    </li>
  )
}
