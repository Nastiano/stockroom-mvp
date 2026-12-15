import { ArrowDownToLine, ArrowUpFromLine, History, Pencil } from 'lucide-react'
import { useI18n } from '../lib/i18n.ts'
import { isLow } from '../lib/stock.ts'
import type { MovementKind, Product } from '../lib/types.ts'

interface Props {
  product: Product
  selected: boolean
  onMove: (product: Product, kind: MovementKind) => void
  onEdit: (product: Product) => void
  onHistory: (product: Product) => void
}

/** A product as a shelf label: SKU, name, stock gauge, actions. */
export function ProductRow({ product, selected, onMove, onEdit, onHistory }: Props) {
  const { m } = useI18n()
  const low = isLow(product)
  const scale = Math.max(product.minStock * 2, product.stock, 1)
  return (
    <li className={`grid gap-3 border-2 border-ink bg-paper p-3 sm:grid-cols-[1fr_auto] sm:items-center ${selected ? 'shadow-[6px_6px_0_var(--color-safety)]' : ''}`} data-testid="product">
      <div className="grid gap-1">
        <p className="font-mono text-xs text-muted">
          {product.sku} · {product.category}
        </p>
        <h3 className="text-lg leading-tight font-bold uppercase">{product.name}</h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="relative h-2.5 w-28 overflow-hidden sm:w-40 border border-ink bg-white" role="presentation">
            <div className={`h-full ${low ? 'hazard' : 'bg-ok'}`} style={{ width: `${(product.stock / scale) * 100}%` }} />
            <div className="absolute top-0 h-full w-px bg-alarm" style={{ left: `${(product.minStock / scale) * 100}%` }} />
          </div>
          <p className="font-mono text-sm whitespace-nowrap">
            <span className="sr-only">{m.product.stock}: </span>
            <strong className="text-base">{product.stock}</strong> <span className="text-muted">/ {m.product.min} {product.minStock}</span>
          </p>
          {low && <span className="bg-alarm px-1.5 py-0.5 font-mono text-xs font-bold whitespace-nowrap text-white uppercase">{m.product.low}</span>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => onMove(product, 'in')} className="inline-flex items-center gap-1 border-2 border-ink bg-white px-2.5 py-1.5 text-sm font-bold" aria-label={`${m.product.in}: ${product.name}`}>
          <ArrowDownToLine className="size-4" aria-hidden /> {m.product.in}
        </button>
        <button type="button" onClick={() => onMove(product, 'out')} disabled={product.stock === 0} className="inline-flex items-center gap-1 border-2 border-ink bg-white px-2.5 py-1.5 text-sm font-bold disabled:opacity-40" aria-label={`${m.product.out}: ${product.name}`}>
          <ArrowUpFromLine className="size-4" aria-hidden /> {m.product.out}
        </button>
        <button type="button" onClick={() => onHistory(product)} className="grid size-9 place-items-center border-2 border-transparent hover:border-ink" aria-label={`${m.product.history}: ${product.name}`} aria-pressed={selected}>
          <History className="size-4" aria-hidden />
        </button>
        <button type="button" onClick={() => onEdit(product)} className="grid size-9 place-items-center border-2 border-transparent hover:border-ink" aria-label={`${m.product.edit}: ${product.name}`}>
          <Pencil className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  )
}
