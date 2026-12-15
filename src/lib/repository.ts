import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { demoStock } from './seed.ts'
import type { Movement, MovementInput, Product, ProductInput } from './types.ts'

export interface Repository {
  readonly mode: 'supabase' | 'local'
  start(): Promise<void>
  products(): Promise<Product[]>
  movements(): Promise<Movement[]>
  saveProduct(input: ProductInput, id?: string): Promise<void>
  deleteProduct(id: string): Promise<void>
  addMovement(input: MovementInput): Promise<void>
  resetDemo(): Promise<void>
}

const KEY = 'stockroom.data.v1'

/** Local demo: data in this browser. Applies the same rules as the database. */
export class LocalRepository implements Repository {
  readonly mode = 'local' as const
  private readonly storage: Storage
  constructor(storage: Storage = window.localStorage) {
    this.storage = storage
  }
  private read(): ReturnType<typeof demoStock> {
    try {
      const raw = this.storage.getItem(KEY)
      if (raw) return JSON.parse(raw)
    } catch {
      // Corrupt storage: start again from the demo data.
    }
    const fresh = demoStock()
    this.storage.setItem(KEY, JSON.stringify(fresh))
    return fresh
  }
  private write(data: ReturnType<typeof demoStock>) {
    this.storage.setItem(KEY, JSON.stringify(data))
  }
  async start() {
    this.read()
  }
  async products() {
    return this.read().products
  }
  async movements() {
    return this.read().movements
  }
  async saveProduct(input: ProductInput, id?: string) {
    const data = this.read()
    if (data.products.some((p) => p.sku === input.sku && p.id !== id)) throw new Error('SKU already exists')
    if (id) Object.assign(data.products.find((p) => p.id === id) ?? {}, input)
    else data.products.push({ id: crypto.randomUUID(), ...input, stock: 0 })
    this.write(data)
  }
  async deleteProduct(id: string) {
    const data = this.read()
    data.products = data.products.filter((p) => p.id !== id)
    data.movements = data.movements.filter((m) => m.productId !== id)
    this.write(data)
  }
  async addMovement(input: MovementInput) {
    const data = this.read()
    const product = data.products.find((p) => p.id === input.productId)
    if (!product) throw new Error('Product not found')
    const next = product.stock + (input.kind === 'in' ? input.quantity : -input.quantity)
    if (next < 0) throw new Error('Not enough stock for this exit')
    product.stock = next
    data.movements.push({ id: crypto.randomUUID(), ...input, createdAt: new Date().toISOString() })
    this.write(data)
  }
  async resetDemo() {
    this.write(demoStock())
  }
}

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data
}

/** Live mode: Supabase, one anonymous workspace per visitor, isolated by Row Level Security. */
export class SupabaseRepository implements Repository {
  readonly mode = 'supabase' as const
  private readonly db: SupabaseClient
  constructor(db: SupabaseClient) {
    this.db = db
  }
  async start() {
    if ((await this.db.auth.getSession()).data.session) return
    check(await this.db.auth.signInAnonymously())
    check(await this.db.rpc('stockroom_seed_demo'))
  }
  async products() {
    const rows = check(await this.db.from('stockroom_products').select('id, sku, name, category, min_stock, stock')) as Array<{
      id: string; sku: string; name: string; category: string; min_stock: number; stock: number
    }>
    return rows.map(({ min_stock, ...rest }) => ({ ...rest, minStock: min_stock }))
  }
  async movements() {
    const rows = check(
      await this.db.from('stockroom_movements').select('id, product_id, kind, quantity, note, created_at').order('created_at', { ascending: false }).limit(200),
    ) as Array<{ id: string; product_id: string; kind: 'in' | 'out'; quantity: number; note: string; created_at: string }>
    return rows.map((r) => ({ id: r.id, productId: r.product_id, kind: r.kind, quantity: r.quantity, note: r.note, createdAt: r.created_at }))
  }
  async saveProduct(input: ProductInput, id?: string) {
    const row = { sku: input.sku, name: input.name.trim(), category: input.category.trim(), min_stock: input.minStock }
    check(id ? await this.db.from('stockroom_products').update(row).eq('id', id) : await this.db.from('stockroom_products').insert(row))
  }
  async deleteProduct(id: string) {
    check(await this.db.from('stockroom_products').delete().eq('id', id))
  }
  async addMovement(input: MovementInput) {
    check(await this.db.from('stockroom_movements').insert({ product_id: input.productId, kind: input.kind, quantity: input.quantity, note: input.note.trim() }))
  }
  async resetDemo() {
    check(await this.db.rpc('stockroom_seed_demo'))
  }
}

export function createRepository(): Repository {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  return url && key
    ? new SupabaseRepository(createClient(url, key, { auth: { persistSession: true, storageKey: 'stockroom.auth' } }))
    : new LocalRepository()
}
