import { useState, type Dispatch } from 'react'
import { average, isGraded } from '../lib/average'
import { formatAverage } from '../lib/format'
import { SEMESTERS, type Course } from '../lib/types'
import type { Action } from '../state'
import type { Confirmation } from './ConfirmDialog'
import { CourseRow } from './CourseRow'

interface Props {
  courses: Course[]
  dispatch: Dispatch<Action>
  confirm(confirmation: Confirmation): void
}

export function CourseList({ courses, dispatch, confirm }: Props) {
  const [semester, setSemester] = useState(SEMESTERS[0])
  const listed = courses.filter(c => c.semester === semester)
  const gradable = listed.filter(c => c.grade !== 'none')

  const remove = (course: Course) =>
    confirm({
      title: '과목을 삭제할까요?',
      body: `${course.name || '이름 없는 과목'}의 성적과 예측 등급을 함께 지워요.`,
      confirmLabel: '삭제',
      onConfirm: () => dispatch({ type: 'removeCourse', id: course.id }),
    })

  return (
    <section id="input" aria-labelledby="input-title">
      <h2 id="input-title">성적 입력</h2>
      <div className="semesters" role="group" aria-label="학기">
        {SEMESTERS.map(s => (
          <button key={s} type="button" aria-pressed={s === semester} onClick={() => setSemester(s)}>
            {s}
          </button>
        ))}
      </div>
      <p className="semester-average">
        <span>
          {semester} 평균 <strong>{formatAverage(average(listed))}</strong>
        </span>
        <span>
          {gradable.length}과목 중 {gradable.filter(isGraded).length}과목 입력
        </span>
      </p>
      {listed.length === 0 && <p className="empty">아직 과목이 없어요. 과목을 추가하고 등급을 골라 보세요.</p>}
      <ul className="courses">
        {listed.map(course => (
          <CourseRow
            key={course.id}
            course={course}
            onChange={patch => dispatch({ type: 'updateCourse', id: course.id, patch })}
            onRemove={() => remove(course)}
          />
        ))}
      </ul>
      <button type="button" className="add" onClick={() => dispatch({ type: 'addCourse', semester })}>
        {semester} 과목 추가
      </button>
    </section>
  )
}
