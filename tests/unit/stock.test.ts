import { beforeEach, describe, expect, it } from 'vitest'
import { LocalRepository } from '../../src/lib/repository.ts'
import { demoStock } from '../../src/lib/seed.ts'
import { filterProducts, NO_FILTERS, productsCsv, totals, validateMovement, validateProduct } from '../../src/lib/stock.ts'

const { products } = demoStock(0)

describe('stock logic', () => {
  it('totals units and low-stock products', () => {
    expect(totals(products)).toEqual({ products: 7, units: 14 + 21 + 35 + 3 + 8 + 8 + 13, low: 4 })
  })

  it('searches name or SKU and filters by category and low stock', () => {
    expect(filterProducts(products, { ...NO_FILTERS, query: 'el-01' }).map((p) => p.sku)).toEqual(['EL-01177', 'EL-01005'])
    expect(filterProducts(products, { ...NO_FILTERS, category: 'Plumbing' })).toHaveLength(2)
    expect(filterProducts(products, { ...NO_FILTERS, lowOnly: true }).map((p) => p.sku).sort()).toEqual(['EL-01177', 'HW-00310', 'HW-00412', 'ST-00142'])
  })

  it('validates products like the database does', () => {
    const ok = { sku: 'NEW-1', name: 'Thing', category: 'Misc', minStock: 0 }
    expect(validateProduct(ok, products)).toEqual({})
    expect(validateProduct({ ...ok, sku: 'bad sku' }, products).sku).toBe('skuFormat')
    expect(validateProduct({ ...ok, sku: 'ST-00142' }, products).sku).toBe('skuTaken')
    expect(validateProduct({ ...ok, sku: 'ST-00142' }, products, 'p1').sku).toBeUndefined()
    expect(validateProduct({ ...ok, minStock: -1, name: ' ' }, products)).toMatchObject({ minStock: 'minInvalid', name: 'nameRequired' })
  })

  it('refuses exits larger than the stock', () => {
    const paint = products.find((p) => p.sku === 'PT-00077')!
    expect(validateMovement({ productId: paint.id, kind: 'out', quantity: 14, note: '' }, paint)).toBe('notEnough')
    expect(validateMovement({ productId: paint.id, kind: 'out', quantity: 13, note: '' }, paint)).toBeNull()
    expect(validateMovement({ productId: paint.id, kind: 'in', quantity: 0, note: '' }, paint)).toBe('quantityInvalid')
  })

  it('exports CSV with quoting and a BOM', () => {
    const csv = productsCsv([{ id: 'x', sku: 'A-1', name: 'Pipe, "large"', category: 'Plumbing', minStock: 2, stock: 1 }])
    expect(csv).toBe('\uFEFFSKU,Name,Category,Stock,Min stock,Low stock\r\nA-1,"Pipe, ""large""",Plumbing,1,2,yes\r\n')
  })
})

describe('LocalRepository', () => {
  let repo: LocalRepository
  beforeEach(() => {
    localStorage.clear()
    repo = new LocalRepository(localStorage)
  })

  it('applies movements to stock and keeps history', async () => {
    const [first] = await repo.products()
    await repo.addMovement({ productId: first.id, kind: 'in', quantity: 5, note: 'Delivery' })
    expect((await repo.products())[0].stock).toBe(first.stock + 5)
    expect((await repo.movements()).filter((m) => m.productId === first.id)).toHaveLength(3)
    await expect(repo.addMovement({ productId: first.id, kind: 'out', quantity: 9999, note: '' })).rejects.toThrow('Not enough stock')
  })

  it('creates products with zero stock, refuses duplicate SKUs, deletes with history', async () => {
    await repo.saveProduct({ sku: 'NEW-1', name: 'New', category: 'Misc', minStock: 1 })
    expect((await repo.products()).find((p) => p.sku === 'NEW-1')?.stock).toBe(0)
    await expect(repo.saveProduct({ sku: 'NEW-1', name: 'Again', category: 'Misc', minStock: 1 })).rejects.toThrow('SKU')
    const [first] = await repo.products()
    await repo.deleteProduct(first.id)
    expect((await repo.movements()).some((m) => m.productId === first.id)).toBe(false)
  })
})
