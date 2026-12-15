import { useEffect, useRef, type ReactNode } from 'react'

/** Native modal dialog: focus trap, Escape and backdrop handled by the browser. */
export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (open && dialog && !dialog.open) dialog.showModal()
    if (!open && dialog?.open) dialog.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[min(520px,calc(100vw-24px))] border-2 border-ink bg-paper p-0 text-ink shadow-[8px_8px_0_var(--color-ink)]"
    >
      {open && (
        <div className="grid gap-4 p-5">
          <h2 className="text-2xl font-bold uppercase">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  )
}

export const fieldClass = 'w-full border-2 border-ink bg-white px-3 py-2 font-mono text-[15px]'
export const labelClass = 'grid gap-1 text-sm font-semibold'
export const errorClass = 'text-sm font-normal text-alarm'
