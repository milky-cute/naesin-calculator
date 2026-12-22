import { SEMESTERS, type SemesterId } from '../lib/types'

export function SemesterTabs({ label, value, onChange }: { label: string; value: SemesterId; onChange(s: SemesterId): void }) {
  return (
    <div className="semesters" role="group" aria-label={label}>
      {SEMESTERS.map(s => (
        <button key={s} type="button" aria-pressed={s === value} onClick={() => onChange(s)}>
          {s}
        </button>
      ))}
    </div>
  )
}
