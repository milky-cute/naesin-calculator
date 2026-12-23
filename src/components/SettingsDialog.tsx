import { useEffect, useRef } from 'react'
import type { Theme } from '../theme'
import { DataControls, type DataControlsProps } from './DataControls'
import { ThemeToggle } from './ThemeToggle'

interface Props extends DataControlsProps {
  open: boolean
  onClose(): void
  theme: Theme
  onTheme(theme: Theme): void
}

export function SettingsDialog({ open, onClose, theme, onTheme, ...data }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="settings"
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={e => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="settings-body">
        <div className="head">
          <h2 id="settings-title">설정</h2>
          <button type="button" className="text" onClick={onClose}>
            닫기
          </button>
        </div>
        <h3>화면 테마</h3>
        <ThemeToggle theme={theme} onChange={onTheme} />
        <DataControls {...data} />
        <p className="license">
          글꼴 Pretendard는 SIL Open Font License 1.1을 따라요.{' '}
          <a href={`${import.meta.env.BASE_URL}pretendard-LICENSE.txt`}>라이선스 전문</a>
        </p>
      </div>
    </dialog>
  )
}
