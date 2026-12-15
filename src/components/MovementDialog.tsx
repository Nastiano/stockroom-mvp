import { useId, useState, type FormEvent } from 'react'
import { useI18n } from '../lib/i18n.ts'
import { validateMovement } from '../lib/stock.ts'
import type { MovementInput, MovementKind, Product } from '../lib/types.ts'
import { errorClass, fieldClass, labelClass, Modal } from './Modal.tsx'

interface Props {
  product: Product
  kind: MovementKind
  busy: boolean
  onClose: () => void
  onSave: (input: MovementInput) => void
}

export function MovementDialog({ product, kind: initialKind, busy, onClose, onSave }: Props) {
  const { m } = useI18n()
  const id = useId()
  const [kind, setKind] = useState<MovementKind>(initialKind)
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')
  const [attempted, setAttempted] = useState(false)
  const input = { productId: product.id, kind, quantity, note }
  const error = attempted ? validateMovement(input, product) : null
  const after = product.stock + (Number.isFinite(quantity) ? (kind === 'in' ? quantity : -quantity) : 0)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    if (validateMovement(input, product)) return document.getElementById(`${id}-quantity`)?.focus()
    onSave(input)
  }

  return (
    <Modal open title={m.form.movement(product.name)} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <fieldset className="grid grid-cols-2 border-2 border-ink">
          <legend className="sr-only">{m.form.kind}</legend>
          {(['in', 'out'] as const).map((k) => (
            <label key={k} className={`cursor-pointer py-2 text-center font-bold uppercase has-[:focus-visible]:outline-2 ${kind === k ? 'bg-ink text-paper' : ''}`}>
              <input type="radio" name={`${id}-kind`} value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              {k === 'in' ? m.product.in : m.product.out}
            </label>
          ))}
        </fieldset>
        <div className={labelClass}>
          <label htmlFor={`${id}-quantity`}>{m.form.quantity}</label>
          <input
            id={`${id}-quantity`}
            type="number"
            min={1}
            inputMode="numeric"
            className={fieldClass}
            value={Number.isNaN(quantity) ? '' : quantity}
            onChange={(e) => setQuantity(e.target.valueAsNumber)}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-after${error ? ` ${id}-error` : ''}`}
          />
          {error && <span id={`${id}-error`} className={errorClass}>{m.form.errors[error]}</span>}
          <span id={`${id}-after`} className="font-mono text-sm font-normal text-muted">{m.form.after(after)}</span>
        </div>
        <div className={labelClass}>
          <label htmlFor={`${id}-note`}>{m.form.note}</label>
          <input id={`${id}-note`} maxLength={140} className={fieldClass} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="ml-auto px-4 py-2 font-semibold">{m.form.cancel}</button>
          <button type="submit" disabled={busy} className="border-2 border-ink bg-safety px-4 py-2 font-bold uppercase disabled:opacity-60">{m.form.record}</button>
        </div>
      </form>
    </Modal>
  )
}
