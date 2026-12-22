import { CUTS5, gradeFromRank, rankStatus } from '../lib/rankGrade'
import { parseInteger } from '../lib/storage'
import { GRADES, GROUPS, type Course, type Grade5, type GradeValue, type SubjectGroup } from '../lib/types'
import { NumberField } from './NumberField'

interface Props {
  course: Course
  onChange(patch: Partial<Omit<Course, 'id'>>): void
  onRemove(): void
}

const CHOICES: Exclude<GradeValue, null>[] = [...GRADES, 'none']
const parseCount = (text: string) => parseInteger(text, 1)

export function CourseRow({ course, onChange, onRemove }: Props) {
  const label = course.name || '이름 없는 과목'
  return (
    <li className="course">
      <input
        className="name"
        type="text"
        aria-label="과목명"
        placeholder="과목명을 입력하세요"
        value={course.name}
        onChange={e => onChange({ name: e.target.value })}
      />
      <label className="field group">
        <span>교과군</span>
        <select value={course.group} onChange={e => onChange({ group: e.target.value as SubjectGroup })}>
          {GROUPS.map(g => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </label>
      <NumberField
        label="학점"
        value={course.credits}
        parse={parseCount}
        onCommit={credits => credits !== null && onChange({ credits })}
      />
      <div className="grades" role="group" aria-label={`${label} 등급`}>
        {CHOICES.map(g => (
          <button
            key={g}
            type="button"
            aria-pressed={course.grade === g}
            onClick={() => onChange({ grade: course.grade === g ? null : g })}
          >
            {g === 'none' ? '없음' : g}
          </button>
        ))}
      </div>
      <details>
        <summary>석차 입력</summary>
        <div className="ranks">
          <NumberField label="석차" nullable value={course.rank} parse={parseCount} onCommit={rank => onChange({ rank })} />
          <NumberField
            label="동점자 수"
            hint="나를 포함한 수. 비우면 1명"
            nullable
            value={course.tieCount}
            parse={parseCount}
            onCommit={tieCount => onChange({ tieCount })}
          />
          <NumberField
            label="수강자 수"
            nullable
            value={course.headcount}
            parse={parseCount}
            onCommit={headcount => onChange({ headcount })}
          />
        </div>
      </details>
      <button type="button" className="remove" aria-label={`${label} 삭제`} onClick={onRemove}>
        삭제
      </button>
      <RankResult course={course} onApply={grade => onChange({ grade })} />
    </li>
  )
}

function RankResult({ course, onApply }: { course: Course; onApply(grade: Grade5): void }) {
  const { rank, tieCount, headcount } = course
  const status = rankStatus(course)
  if (status === 'empty') return null
  if (status === 'invalid') return <p className="rank-result error">석차와 동점자 수가 수강자 수보다 커요</p>
  if (status === 'incomplete' || rank === null || headcount === null) {
    return <p className="rank-result">석차와 수강자 수를 모두 넣으면 등급을 계산해요</p>
  }
  const grade = gradeFromRank({ rank, tieCount, headcount }, CUTS5) as Grade5
  if (grade === course.grade) return <p className="rank-result">석차로는 {grade}등급, 입력한 등급과 같아요</p>
  return (
    <p className="rank-result differs">
      석차로는 {grade}등급
      <button type="button" onClick={() => onApply(grade)}>
        적용
      </button>
    </p>
  )
}
