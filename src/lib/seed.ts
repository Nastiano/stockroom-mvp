import type { Movement, Product } from './types.ts'

/** Same content as stockroom_seed_demo() in the migration. */
export function demoStock(now = Date.now()): { products: Product[]; movements: Movement[] } {
  const rows: Array<[string, string, string, number, number, number]> = [
    ['ST-00142', 'Copper fitting 22 mm', 'Plumbing', 20, 34, 20],
    ['ST-00218', 'PVC pipe 40 mm, 3 m', 'Plumbing', 10, 25, 4],
    ['EL-01005', 'LED bulb E27 9 W', 'Electrical', 30, 120, 85],
    ['EL-01177', 'Cable 2.5 mm², 100 m', 'Electrical', 5, 12, 9],
    ['HW-00310', 'Wood screws 4x40 (box)', 'Hardware', 15, 60, 52],
    ['HW-00412', 'Wall anchors 8 mm (box)', 'Hardware', 15, 18, 10],
    ['PT-00077', 'Wall paint white 4 L', 'Paint', 8, 16, 3],
  ]
  const products: Product[] = []
  const movements: Movement[] = []
  rows.forEach(([sku, name, category, minStock, received, used], i) => {
    const id = `p${i + 1}`
    products.push({ id, sku, name, category, minStock, stock: received - used })
    movements.push({ id: `${id}-in`, productId: id, kind: 'in', quantity: received, note: 'Opening stock', createdAt: new Date(now - (i + 10) * 3600_000).toISOString() })
    movements.push({ id: `${id}-out`, productId: id, kind: 'out', quantity: used, note: 'Orders', createdAt: new Date(now - (i + 1) * 3600_000).toISOString() })
  })
  return { products, movements }
}
