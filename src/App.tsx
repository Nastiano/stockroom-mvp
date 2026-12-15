import { Download, Plus, RotateCcw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { FrameBar } from './components/FrameBar.tsx'
import { MovementDialog } from './components/MovementDialog.tsx'
import { ProductDialog } from './components/ProductDialog.tsx'
import { ProductRow } from './components/ProductRow.tsx'
import { useStock } from './hooks/useStock.ts'
import { useI18n } from './lib/i18n.ts'
import type { Repository } from './lib/repository.ts'
import { categories, filterProducts, movementsFor, NO_FILTERS, productsCsv, totals, type Filters } from './lib/stock.ts'
import type { MovementKind, Product } from './lib/types.ts'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  URL.revokeObjectURL(url)
}

export function App({ repo }: { repo: Repository }) {
  const { m } = useI18n()
  const stock = useStock(repo)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [editing, setEditing] = useState<{ product: Product | null; key: number } | null>(null)
  const [moving, setMoving] = useState<{ product: Product; kind: MovementKind } | null>(null)
  const [historyFor, setHistoryFor] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  // Status messages stay readable for a few seconds, then clear (the live region already announced them).
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 4000)
    return () => window.clearTimeout(timer)
  }, [message])
  const visible = useMemo(() => filterProducts(stock.products, filters), [stock.products, filters])
  const sum = totals(stock.products)
  const cats = categories(stock.products)
  const historyProduct = stock.products.find((p) => p.id === historyFor) ?? null
  const history = movementsFor(stock.movements, historyProduct?.id ?? null).slice(0, 30)
  const fail = (error: Error) => setMessage(m.messages.error + error.message)
  const time = new Intl.DateTimeFormat(m.locale, { dateStyle: 'short', timeStyle: 'short' })

  return (
    <>
      <FrameBar />
      <main className="mx-auto grid max-w-[1400px] gap-5 px-4 pt-6 pb-12 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-5xl font-bold tracking-tight uppercase sm:text-6xl">{m.title}</h1>
            <p className="mt-1 max-w-xl text-muted">{m.tagline}</p>
          </div>
          <p className="inline-flex items-center gap-2 border-2 border-ink bg-paper px-3 py-1 font-mono text-sm">
            <span className={`size-2 ${repo.mode === 'supabase' ? 'bg-ok' : 'bg-safety'}`} aria-hidden />
            {m.mode[repo.mode]}
          </p>
        </header>

        {stock.loading ? (
          <output className="py-16 text-center text-muted">{m.messages.loading}</output>
        ) : stock.error ? (
          <div role="alert" className="grid justify-items-center gap-3 border-2 border-ink bg-paper p-10 text-center">
            <p className="font-bold">{m.messages.loadError}</p>
            <p className="text-sm text-muted">{stock.error.message}</p>
            <button type="button" onClick={() => stock.retry()} className="bg-ink px-4 py-2 font-bold text-paper">{m.messages.retry}</button>
          </div>
        ) : (
          <>
            <section aria-label={m.totals.products} className="grid grid-cols-3 border-2 border-ink bg-paper">
              {[
                [m.totals.products, sum.products, false],
                [m.totals.units, sum.units, false],
                [m.totals.low, sum.low, sum.low > 0],
              ].map(([label, value, alert], i) => (
                <div key={String(label)} className={`p-3 ${i ? 'border-l-2 border-ink' : ''} ${alert ? 'bg-safety' : ''}`}>
                  <p className="text-xs font-semibold uppercase">{label}</p>
                  <p className="font-mono text-3xl font-semibold">{value as number}</p>
                </div>
              ))}
            </section>

            <div className="flex flex-wrap items-end gap-3">
              <label className="relative min-w-56 flex-1">
                <span className="sr-only">{m.toolbar.search}</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
                <input type="search" value={filters.query} onChange={(e) => setFilters({ ...filters, query: e.target.value })} placeholder={m.toolbar.placeholder} className="h-11 w-full border-2 border-ink bg-white pr-3 pl-9 font-mono" />
              </label>
              <label className="grid gap-1 text-xs font-semibold uppercase">
                {m.toolbar.category}
                <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} className="h-11 border-2 border-ink bg-white px-2 font-mono normal-case">
                  <option value="any">{m.toolbar.all}</option>
                  {cats.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="inline-flex h-11 items-center gap-2 border-2 border-ink bg-white px-3 font-semibold">
                <input type="checkbox" checked={filters.lowOnly} onChange={(e) => setFilters({ ...filters, lowOnly: e.target.checked })} className="size-4 accent-ink" />
                {m.toolbar.lowOnly}
              </label>
              <div className="ml-auto flex flex-wrap gap-2">
                <button type="button" onClick={() => (download('stockroom-products.csv', productsCsv(visible)), setMessage(m.messages.exported))} className="inline-flex h-11 items-center gap-1.5 border-2 border-ink bg-white px-3 font-bold">
                  <Download className="size-4" aria-hidden /> {m.toolbar.export}
                </button>
                <button type="button" onClick={() => stock.reset.mutate(undefined, { onSuccess: () => (setHistoryFor(null), setMessage(m.messages.reset)), onError: fail })} className="inline-flex h-11 items-center gap-1.5 border-2 border-ink bg-white px-3 font-bold">
                  <RotateCcw className="size-4" aria-hidden /> {m.toolbar.reset}
                </button>
                <button type="button" onClick={() => setEditing({ product: null, key: Date.now() })} className="inline-flex h-11 items-center gap-1.5 border-2 border-ink bg-safety px-4 font-bold uppercase">
                  <Plus className="size-4" aria-hidden /> {m.toolbar.add}
                </button>
              </div>
              <output className="w-full font-mono text-sm text-muted">{m.toolbar.showing(visible.length, stock.products.length)}</output>
            </div>

            <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
              <h2 className="sr-only">{m.totals.products}</h2>
              <ul className="grid gap-3" aria-label={m.totals.products}>
                {visible.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    selected={product.id === historyFor}
                    onMove={(p, kind) => setMoving({ product: p, kind })}
                    onEdit={(p) => setEditing({ product: p, key: Date.now() })}
                    onHistory={(p) => setHistoryFor((current) => (current === p.id ? null : p.id))}
                  />
                ))}
                {visible.length === 0 && <li className="border-2 border-dashed border-ink p-8 text-center text-muted">{m.product.empty}</li>}
              </ul>

              <section aria-labelledby="history-title" className="border-2 border-ink bg-paper lg:sticky lg:top-4">
                <header className="flex items-center justify-between gap-2 border-b-2 border-ink bg-ink px-3 py-2 text-paper">
                  <h2 id="history-title" className="font-bold uppercase">{m.history.title}</h2>
                  {historyProduct && (
                    <button type="button" onClick={() => setHistoryFor(null)} className="text-sm underline">{m.history.showAll}</button>
                  )}
                </header>
                <p className="px-3 pt-2 font-mono text-xs text-muted">{historyProduct ? m.history.for(historyProduct.name) : m.history.all}</p>
                <ol className="grid max-h-[60svh] overflow-auto px-3 pb-3">
                  {history.map((move) => {
                    const product = stock.products.find((p) => p.id === move.productId)
                    return (
                      <li key={move.id} className="grid grid-cols-[auto_1fr_auto] items-baseline gap-2 border-b border-line py-2 text-sm">
                        <span className={`font-mono text-xs font-bold uppercase ${move.kind === 'in' ? 'text-ok' : 'text-alarm'}`}>{move.kind === 'in' ? m.history.in : m.history.out}</span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{product?.name}</span>
                          <span className="block font-mono text-xs text-muted">{time.format(new Date(move.createdAt))}{move.note ? ` · ${move.note}` : ''}</span>
                        </span>
                        <span className="font-mono font-semibold">{move.kind === 'in' ? '+' : '−'}{move.quantity}</span>
                      </li>
                    )
                  })}
                  {history.length === 0 && <li className="py-6 text-center text-muted">{m.history.empty}</li>}
                </ol>
              </section>
            </div>
          </>
        )}
        <output className="sr-only" aria-live="polite">{message}</output>
        {message && <p aria-hidden className="fixed bottom-4 left-1/2 z-10 -translate-x-1/2 border-2 border-ink bg-safety px-4 py-2 font-bold shadow-[4px_4px_0_var(--color-ink)]">{message}</p>}
      </main>

      {editing && (
        <ProductDialog
          key={editing.key}
          open
          product={editing.product}
          products={stock.products}
          categories={cats}
          busy={stock.save.isPending || stock.remove.isPending}
          onClose={() => setEditing(null)}
          onSave={(input) => stock.save.mutate({ input, id: editing.product?.id }, { onSuccess: () => (setEditing(null), setMessage(m.messages.saved)), onError: fail })}
          onDelete={(p) => stock.remove.mutate(p.id, { onSuccess: () => (setEditing(null), setMessage(m.messages.deleted)), onError: fail })}
        />
      )}
      {moving && (
        <MovementDialog
          product={moving.product}
          kind={moving.kind}
          busy={stock.move.isPending}
          onClose={() => setMoving(null)}
          onSave={(input) => stock.move.mutate(input, { onSuccess: () => (setMoving(null), setMessage(m.messages.recorded)), onError: fail })}
        />
      )}
    </>
  )
}
