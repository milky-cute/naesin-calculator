import { useEffect, useRef } from 'react'

export interface Confirmation {
  title: string
  body: string
  confirmLabel: string
  onConfirm(): void
}

export function ConfirmDialog(props: Confirmation & { open: boolean; onCancel(): void }) {
  const { open, title, body, confirmLabel, onConfirm, onCancel } = props
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={e => {
        e.preventDefault()
        onCancel()
      }}
    >
      <h2 id="confirm-title">{title}</h2>
      <p>{body}</p>
      <div className="dialog-actions">
        <button type="button" onClick={onCancel}>
          취소
        </button>
        <button type="button" className="primary" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
