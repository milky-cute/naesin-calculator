import type { AppData, TrackType } from '../types'
import { resolveBasis } from './basis'
import { compareTrack, myNineGrade, type Comparison, type MyNineGrade } from './compare'
import { extraCoursesOf, findUniversity, tracksOf, type Track } from './data'
import { customMinimumLabel, minimumLabel, trackLabel, type MinimumTone, type ShortLabel, type VerdictTone } from './labels'
import type { Item } from './list'

/** 목록의 한 줄과 상세 창이 함께 쓰는 값 */
export interface TrackView {
  title: string
  university: string
  shortUniversity: string
  /** 같은 대학의 다른 전형과 구별해야 할 때만 있는 모집단위 */
  detailUnit: string | null
  type: TrackType
  isCustom: boolean
  cut50: number | null
  cut70: number | null
  average: number | null
  /** 한 줄에 보일 입결 하나 */
  cut: { label: '70%' | '평균'; value: number | null }
  mine: MyNineGrade
  comparison: Comparison
  verdict: ShortLabel<VerdictTone>
  minimum: ShortLabel<MinimumTone>
}

export const unitOf = (track: Track) => (track.campus === null ? track.unit : `${track.unit} ${track.campus}캠퍼스`)

export const subjectsText = ({ subjects, status }: Track): string =>
  subjects?.text ?? (status === 'unknown' ? '확인 필요' : '서류를 종합해서 평가해 정해진 반영 교과가 없어요.')

export function viewItem(item: Item, data: AppData): TrackView {
  const { exam, basis: setting } = data.college
  const basis = resolveBasis(data.courses, setting)
  const { cut50, cut70, average } =
    item.kind === 'custom' ? { ...item.custom, average: null } : (item.track.result ?? { cut50: null, cut70: null, average: null })
  const mine =
    item.kind === 'custom'
      ? myNineGrade(data.courses, null, basis)
      : myNineGrade(data.courses, item.track.subjects, basis, extraCoursesOf(item.id))
  const comparison = compareTrack({ type: item.type, cut70, average, basis, mine })

  const university = findUniversity(item.universityId)?.name ?? '목록에서 찾을 수 없는 대학'
  const units = new Set(tracksOf(item.universityId).map(unitOf))
  return {
    ...(item.kind === 'custom'
      ? {
          title: item.custom.name || '이름 없는 전형',
          detailUnit: item.custom.unit || null,
          minimum: customMinimumLabel(item.custom.minimumMemo),
        }
      : {
          title: item.track.track,
          detailUnit: units.size > 1 ? unitOf(item.track) : null,
          minimum: minimumLabel(item.track.minimum, exam),
        }),
    university,
    shortUniversity: university.replace('대학교', '대'),
    type: item.type,
    isCustom: item.kind === 'custom',
    cut50,
    cut70,
    average,
    cut: cut70 === null && average !== null ? { label: '평균', value: average } : { label: '70%', value: cut70 },
    mine,
    comparison,
    verdict: trackLabel(comparison, mine),
  }
}
