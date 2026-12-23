import { useState, type Dispatch } from 'react'
import { average, isGraded } from '../lib/average'
import { formatAverage } from '../lib/format'
import { SEMESTERS, type Course } from '../lib/types'
import type { Action } from '../state'
import type { Confirmation } from './ConfirmDialog'
import { CourseRow, type Expansion } from './CourseRow'
import { SemesterTabs } from './SemesterTabs'

interface Props {
  courses: Course[]
  dispatch: Dispatch<Action>
  confirm(confirmation: Confirmation): void
}

export function CourseList({ courses, dispatch, confirm }: Props) {
  const [semester, setSemester] = useState(SEMESTERS[0])
  /** 한 번에 한 과목만 펼친다 */
  const [expanded, setExpanded] = useState<({ id: string } & Expansion) | null>(null)
  const listed = courses.filter(c => c.semester === semester)
  const gradable = listed.filter(c => c.grade !== 'none')
  const graded = gradable.filter(isGraded).length

  /** 펼친 채 두면 돌아왔을 때 초점이 다시 입력칸으로 튄다 */
  const changeSemester = (next: typeof semester) => {
    setSemester(next)
    setExpanded(null)
  }

  const remove = (course: Course) =>
    confirm({
      title: '과목을 삭제할까요?',
      body: `${course.name || '이름 없는 과목'}의 성적과 예측 등급을 함께 지워요.`,
      confirmLabel: '삭제',
      onConfirm: () => dispatch({ type: 'removeCourse', id: course.id }),
    })

  const add = () => {
    const id = crypto.randomUUID()
    dispatch({ type: 'addCourse', semester, id })
    setExpanded({ id, focus: 'name' })
  }

  return (
    <section aria-labelledby="grades-title">
      <h2 id="grades-title" className="visually-hidden">
        성적
      </h2>
      <div className="grades-head">
        <SemesterTabs label="입력할 학기" value={semester} onChange={changeSemester} />
        <p className="semester-average">
          <span>
            {semester} 평균 <strong>{formatAverage(average(listed))}</strong>
          </span>
          <small>
            {graded}/{gradable.length}과목 입력
          </small>
        </p>
      </div>
      {listed.length === 0 && <p className="empty">아직 과목이 없어요. 과목을 추가하고 등급을 골라 보세요.</p>}
      <ul className="courses">
        {listed.map((course, i) => (
          <CourseRow
            key={course.id}
            course={course}
            expansion={expanded?.id === course.id ? expanded : null}
            onExpand={focus => setExpanded({ id: course.id, focus })}
            onCollapse={() => setExpanded(null)}
            onChange={patch => dispatch({ type: 'updateCourse', id: course.id, patch })}
            isFirst={i === 0}
            isLast={i === listed.length - 1}
            onMove={delta => dispatch({ type: 'moveCourse', id: course.id, delta })}
            onRemove={() => remove(course)}
          />
        ))}
      </ul>
      <button type="button" className="add" onClick={add}>
        {semester} 과목 추가
      </button>
    </section>
  )
}
