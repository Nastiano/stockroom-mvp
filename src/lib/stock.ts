import type { Movement, MovementInput, Product, ProductInput } from './types.ts'

export const isLow = (product: Product) => product.stock <= product.minStock

export interface Filters {
  query: string
  category: string
  lowOnly: boolean
}

export const NO_FILTERS: Filters = { query: '', category: 'any', lowOnly: false }

export function filterProducts(products: readonly Product[], filters: Filters): Product[] {
  const query = filters.query.trim().toLowerCase()
  return products
    .filter((p) => !query || p.name.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query))
    .filter((p) => filters.category === 'any' || p.category === filters.category)
    .filter((p) => !filters.lowOnly || isLow(p))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const categories = (products: readonly Product[]) => [...new Set(products.map((p) => p.category))].sort()

export function totals(products: readonly Product[]) {
  return {
    products: products.length,
    units: products.reduce((sum, p) => sum + p.stock, 0),
    low: products.filter(isLow).length,
  }
}

export type ProductError = 'skuFormat' | 'skuTaken' | 'nameRequired' | 'categoryRequired' | 'minInvalid'
export type MovementError = 'quantityInvalid' | 'notEnough'

/** Mirrors the database constraints. */
export function validateProduct(input: ProductInput, products: readonly Product[], editingId?: string) {
  const errors: Partial<Record<keyof ProductInput, ProductError>> = {}
  if (!/^[A-Z0-9][A-Z0-9-]{1,23}$/.test(input.sku)) errors.sku = 'skuFormat'
  else if (products.some((p) => p.sku === input.sku && p.id !== editingId)) errors.sku = 'skuTaken'
  if (!input.name.trim()) errors.name = 'nameRequired'
  if (!input.category.trim()) errors.category = 'categoryRequired'
  if (!Number.isInteger(input.minStock) || input.minStock < 0 || input.minStock > 100000) errors.minStock = 'minInvalid'
  return errors
}

export function validateMovement(input: MovementInput, product: Product): MovementError | null {
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 100000) return 'quantityInvalid'
  if (input.kind === 'out' && input.quantity > product.stock) return 'notEnough'
  return null
}

/** CSV of the products, RFC 4180 quoting; a UTF-8 BOM so spreadsheet apps read accents correctly. */
export function productsCsv(products: readonly Product[]): string {
  const cell = (value: string | number) => {
    const text = String(value)
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const rows = [['SKU', 'Name', 'Category', 'Stock', 'Min stock', 'Low stock']]
  for (const p of products) rows.push([p.sku, p.name, p.category, String(p.stock), String(p.minStock), isLow(p) ? 'yes' : 'no'])
  return '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

export const movementsFor = (movements: readonly Movement[], productId: string | null) =>
  movements
    .filter((m) => !productId || m.productId === productId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
