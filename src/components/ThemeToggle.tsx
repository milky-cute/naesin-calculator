import type { Theme } from '../theme'

const OPTIONS: [Theme, string][] = [
  ['system', '시스템'],
  ['light', '라이트'],
  ['dark', '다크'],
]

export function ThemeToggle({ theme, onChange }: { theme: Theme; onChange(theme: Theme): void }) {
  return (
    <div className="theme" role="group" aria-label="화면 테마">
      {OPTIONS.map(([value, label]) => (
        <button key={value} type="button" aria-pressed={theme === value} onClick={() => onChange(value)}>
          {label}
        </button>
      ))}
    </div>
  )
}
