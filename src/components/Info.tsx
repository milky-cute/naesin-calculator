import { useId, type ReactNode } from 'react'

/** 누르면 열리는 설명. 바깥을 누르거나 Esc로 닫히는 것은 브라우저가 맡는다 */
export function Info({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  return (
    <>
      <button type="button" className="info" aria-label={`${label} 설명`} popoverTarget={id}>
        <span aria-hidden="true">i</span>
      </button>
      <div id={id} popover="auto" className="popover">
        {children}
        <button type="button" className="text" popoverTarget={id} popoverTargetAction="hide">
          닫기
        </button>
      </div>
    </>
  )
}
