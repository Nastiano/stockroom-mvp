import { useId, useState, type FormEvent } from 'react'
import { useI18n } from '../lib/i18n.ts'
import { validateProduct } from '../lib/stock.ts'
import type { Product, ProductInput } from '../lib/types.ts'
import { errorClass, fieldClass, labelClass, Modal } from './Modal.tsx'

interface Props {
  open: boolean
  product: Product | null
  products: readonly Product[]
  categories: readonly string[]
  busy: boolean
  onClose: () => void
  onSave: (input: ProductInput) => void
  onDelete: (product: Product) => void
}

export function ProductDialog({ open, product, products, categories, busy, onClose, onSave, onDelete }: Props) {
  const { m } = useI18n()
  const id = useId()
  const [values, setValues] = useState<ProductInput>(
    product ? { sku: product.sku, name: product.name, category: product.category, minStock: product.minStock } : { sku: '', name: '', category: '', minStock: 0 },
  )
  const [attempted, setAttempted] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const errors = attempted ? validateProduct(values, products, product?.id) : {}
  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => setValues((v) => ({ ...v, [key]: value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    const found = validateProduct(values, products, product?.id)
    const first = (['sku', 'name', 'category', 'minStock'] as const).find((key) => found[key])
    if (first) return document.getElementById(`${id}-${first}`)?.focus()
    onSave({ ...values, name: values.name.trim(), category: values.category.trim() })
  }

  const field = (key: keyof ProductInput, label: string, input: React.ReactNode, hint?: string) => (
    <div className={labelClass}>
      <label htmlFor={`${id}-${key}`}>{label}</label>
      {input}
      {hint && !errors[key] && <span className="text-xs font-normal text-muted">{hint}</span>}
      {errors[key] && (
        <span id={`${id}-${key}-error`} className={errorClass}>
          {m.form.errors[errors[key]!]}
        </span>
      )}
    </div>
  )
  const a11y = (key: keyof ProductInput) => ({
    id: `${id}-${key}`,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${id}-${key}-error` : undefined,
  })

  return (
    <Modal open={open} title={product ? m.form.editProduct : m.form.newProduct} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        {field('sku', m.form.sku, <input {...a11y('sku')} className={fieldClass} value={values.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} />, m.form.skuHint)}
        {field('name', m.form.name, <input {...a11y('name')} className={fieldClass} value={values.name} onChange={(e) => set('name', e.target.value)} />)}
        <div className="grid gap-4 sm:grid-cols-2">
          {field(
            'category',
            m.form.category,
            <>
              <input {...a11y('category')} list={`${id}-categories`} className={fieldClass} value={values.category} onChange={(e) => set('category', e.target.value)} />
              <datalist id={`${id}-categories`}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </datalist>
            </>,
          )}
          {field('minStock', m.form.minStock, <input {...a11y('minStock')} type="number" min={0} inputMode="numeric" className={fieldClass} value={Number.isNaN(values.minStock) ? '' : values.minStock} onChange={(e) => set('minStock', e.target.valueAsNumber)} />)}
        </div>
        {confirming && product ? (
          <div className="grid gap-3 border-2 border-alarm bg-white p-3" role="alertdialog" aria-label={m.form.confirmDelete(product.name)}>
            <p className="font-semibold text-alarm">{m.form.confirmDelete(product.name)}</p>
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => onDelete(product)} className="bg-alarm px-4 py-2 font-bold text-white uppercase">{m.form.confirm}</button>
              <button type="button" onClick={() => setConfirming(false)} className="px-4 py-2 font-semibold">{m.form.cancel}</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {product && (
              <button type="button" onClick={() => setConfirming(true)} className="px-3 py-2 font-semibold text-alarm underline">{m.form.delete}</button>
            )}
            <button type="button" onClick={onClose} className="ml-auto px-4 py-2 font-semibold">{m.form.cancel}</button>
            <button type="submit" disabled={busy} className="border-2 border-ink bg-safety px-4 py-2 font-bold uppercase disabled:opacity-60">{m.form.save}</button>
          </div>
        )}
      </form>
    </Modal>
  )
}
