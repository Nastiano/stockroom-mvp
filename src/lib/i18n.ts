import { createContext, useContext } from 'react'
import type { MovementError, ProductError } from './stock.ts'

const en = {
  locale: 'en-US',
  frame: { project: '02 / Stockroom', back: 'Portfolio', demo: 'Demo data', language: 'Language' },
  title: 'Stockroom',
  tagline: 'Compact inventory: products, stock in and out, and their history.',
  mode: { supabase: 'Live database (Supabase)', local: 'Local demo: saved in this browser' },
  totals: { products: 'Products', units: 'Units in stock', low: 'Low stock' },
  toolbar: {
    search: 'Search products', placeholder: 'Search name or SKU', category: 'Category', all: 'All',
    lowOnly: 'Low stock only', export: 'Export CSV', reset: 'Reset demo', add: 'New product',
    showing: (n: number, total: number) => `Showing ${n} of ${total} products`,
  },
  product: {
    stock: 'In stock', min: 'Min', low: 'Low stock', in: 'Stock in', out: 'Stock out', edit: 'Edit', history: 'History',
    empty: 'No products match. Clear the filters or add a product.',
  },
  history: { title: 'Movement history', all: 'All products', for: (name: string) => `For ${name}`, showAll: 'Show all',
    in: 'In', out: 'Out', empty: 'No movements yet.' },
  form: {
    newProduct: 'New product', editProduct: 'Edit product', sku: 'SKU', skuHint: 'Capital letters, numbers and dashes.',
    name: 'Name', category: 'Category', minStock: 'Minimum stock', save: 'Save product', cancel: 'Cancel',
    delete: 'Delete product', confirmDelete: (name: string) => `Delete ${name} and its history?`, confirm: 'Delete',
    movement: (name: string) => `Stock movement: ${name}`, kind: 'Type', quantity: 'Quantity', note: 'Note (optional)',
    after: (n: number) => `Stock after this movement: ${n}`, record: 'Record movement',
    errors: {
      skuFormat: 'Use 2–24 capital letters, numbers or dashes.', skuTaken: 'Another product already uses this SKU.',
      nameRequired: 'Enter a name.', categoryRequired: 'Enter a category.', minInvalid: 'Enter a whole number from 0.',
      quantityInvalid: 'Enter a whole number from 1.', notEnough: 'There is not enough stock for this exit.',
    } satisfies Record<ProductError | MovementError, string>,
  },
  messages: {
    saved: 'Product saved.', deleted: 'Product deleted.', recorded: 'Movement recorded.', reset: 'Demo data restored.',
    exported: 'CSV downloaded.', error: 'That change was not saved: ', loading: 'Loading inventory…', loadError: 'Inventory could not be loaded.', retry: 'Try again',
  },
}
export type Messages = typeof en

const es: Messages = {
  locale: 'es-CL',
  frame: { project: '02 / Stockroom', back: 'Portafolio', demo: 'Datos de demo', language: 'Idioma' },
  title: 'Stockroom',
  tagline: 'Inventario compacto: productos, entradas y salidas de stock, y su historial.',
  mode: { supabase: 'Base de datos en vivo (Supabase)', local: 'Demo local: se guarda en este navegador' },
  totals: { products: 'Productos', units: 'Unidades en stock', low: 'Stock bajo' },
  toolbar: {
    search: 'Buscar productos', placeholder: 'Buscar por nombre o SKU', category: 'Categoría', all: 'Todas',
    lowOnly: 'Solo stock bajo', export: 'Exportar CSV', reset: 'Restaurar demo', add: 'Nuevo producto',
    showing: (n, total) => `Mostrando ${n} de ${total} productos`,
  },
  product: {
    stock: 'En stock', min: 'Mín.', low: 'Stock bajo', in: 'Entrada', out: 'Salida', edit: 'Editar', history: 'Historial',
    empty: 'Ningún producto coincide. Limpia los filtros o agrega un producto.',
  },
  history: { title: 'Historial de movimientos', all: 'Todos los productos', for: (name) => `De ${name}`, showAll: 'Ver todo',
    in: 'Entrada', out: 'Salida', empty: 'Aún no hay movimientos.' },
  form: {
    newProduct: 'Nuevo producto', editProduct: 'Editar producto', sku: 'SKU', skuHint: 'Mayúsculas, números y guiones.',
    name: 'Nombre', category: 'Categoría', minStock: 'Stock mínimo', save: 'Guardar producto', cancel: 'Cancelar',
    delete: 'Eliminar producto', confirmDelete: (name) => `¿Eliminar ${name} y su historial?`, confirm: 'Eliminar',
    movement: (name) => `Movimiento de stock: ${name}`, kind: 'Tipo', quantity: 'Cantidad', note: 'Nota (opcional)',
    after: (n) => `Stock después del movimiento: ${n}`, record: 'Registrar movimiento',
    errors: {
      skuFormat: 'Usa de 2 a 24 mayúsculas, números o guiones.', skuTaken: 'Otro producto ya usa este SKU.',
      nameRequired: 'Ingresa un nombre.', categoryRequired: 'Ingresa una categoría.', minInvalid: 'Ingresa un número entero desde 0.',
      quantityInvalid: 'Ingresa un número entero desde 1.', notEnough: 'No hay stock suficiente para esta salida.',
    },
  },
  messages: {
    saved: 'Producto guardado.', deleted: 'Producto eliminado.', recorded: 'Movimiento registrado.', reset: 'Datos de demo restaurados.',
    exported: 'CSV descargado.', error: 'Ese cambio no se guardó: ', loading: 'Cargando inventario…', loadError: 'No se pudo cargar el inventario.', retry: 'Reintentar',
  },
}

export type Lang = 'en' | 'es'
export const messages: Record<Lang, Messages> = { en, es }
export function initialLang(): Lang {
  try {
    const stored = localStorage.getItem('stockroom.lang')
    if (stored === 'en' || stored === 'es') return stored
  } catch {
    // Storage unavailable.
  }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}
export const I18nContext = createContext<{ lang: Lang; m: Messages; setLang: (lang: Lang) => void }>({ lang: 'en', m: en, setLang: () => {} })
export const useI18n = () => useContext(I18nContext)
