import type { College, CollegeEntry, CustomTrack, TrackType } from '../types'
import { findUniversity, tracksOf, type Track, type University } from './data'

export type Filter = '전체' | TrackType
export type Item = { id: string; universityId: string; type: TrackType } & (
  | { kind: 'track'; track: Track }
  | { kind: 'custom'; custom: CustomTrack }
)

export interface Group {
  entry: CollegeEntry
  university: University | undefined
  items: Item[]
  /** 관심 전형 묶음에 있어서 여기에는 보이지 않는 전형 수 */
  hidden: number
}

const itemsOf = ({ universityId, custom }: CollegeEntry): Item[] => [
  ...tracksOf(universityId).map((track): Item => ({ kind: 'track', id: track.id, universityId, type: track.type, track })),
  ...custom.map((c): Item => ({ kind: 'custom', id: c.id, universityId, type: c.type, custom: c })),
]

export function buildList({ list, starred }: College, filter: Filter): { starred: Item[]; groups: Group[] } {
  const matches = (item: Item) => filter === '전체' || item.type === filter
  const all = list.flatMap(itemsOf)
  return {
    starred: starred.flatMap(id => all.find(item => item.id === id) ?? []).filter(matches),
    groups: list.flatMap(entry => {
      const matched = itemsOf(entry).filter(matches)
      const items = matched.filter(item => !starred.includes(item.id))
      if (filter !== '전체' && items.length === 0) return []
      return [{ entry, university: findUniversity(entry.universityId), items, hidden: matched.length - items.length }]
    }),
  }
}

export const findItem = ({ list }: College, id: string): Item | undefined => list.flatMap(itemsOf).find(item => item.id === id)
