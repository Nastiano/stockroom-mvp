export interface Product {
  id: string
  sku: string
  name: string
  category: string
  minStock: number
  stock: number
}

export type MovementKind = 'in' | 'out'

export interface Movement {
  id: string
  productId: string
  kind: MovementKind
  quantity: number
  note: string
  createdAt: string
}

export interface ProductInput {
  sku: string
  name: string
  category: string
  minStock: number
}

export interface MovementInput {
  productId: string
  kind: MovementKind
  quantity: number
  note: string
}
