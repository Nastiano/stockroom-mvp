import { QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { LocalRepository } from '../../src/lib/repository.ts'
import { Root } from '../../src/Root.tsx'

function setup() {
  render(<Root repo={new LocalRepository(localStorage)} client={new QueryClient({ defaultOptions: { queries: { retry: false } } })} />)
  return userEvent.setup()
}
const row = (name: string) => within(screen.getByRole('heading', { name }).closest('li') as HTMLElement)

describe('Stockroom', () => {
  it('shows products, totals and low-stock warnings', async () => {
    setup()
    expect(await screen.findAllByTestId('product')).toHaveLength(7)
    expect(screen.getAllByText('Low stock').length).toBeGreaterThan(1)
    expect(row('Wall paint white 4 L').getByText('13')).toBeTruthy()
  })

  it('records a stock exit and refuses one larger than the stock', async () => {
    const user = setup()
    await user.click(await screen.findByRole('button', { name: 'Stock out: Wall paint white 4 L' }))
    const quantity = screen.getByLabelText('Quantity')
    await user.clear(quantity)
    await user.type(quantity, '20')
    await user.click(screen.getByRole('button', { name: 'Record movement' }))
    expect(screen.getByText('There is not enough stock for this exit.')).toBeTruthy()
    await user.clear(quantity)
    await user.type(quantity, '3')
    expect(screen.getByText('Stock after this movement: 10')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Record movement' }))
    await waitFor(() => expect(row('Wall paint white 4 L').getByText('10')).toBeTruthy())
  })

  it('adds a product after validating its SKU', async () => {
    const user = setup()
    await user.click(await screen.findByRole('button', { name: 'New product' }))
    await user.type(screen.getByLabelText('SKU'), 'st-00142')
    await user.type(screen.getByLabelText('Name'), 'Brass valve')
    await user.type(within(screen.getByRole('dialog')).getByLabelText('Category'), 'Plumbing')
    await user.click(screen.getByRole('button', { name: 'Save product' }))
    expect(screen.getByText('Another product already uses this SKU.')).toBeTruthy()
    await user.clear(screen.getByLabelText('SKU'))
    await user.type(screen.getByLabelText('SKU'), 'st-00999')
    await user.click(screen.getByRole('button', { name: 'Save product' }))
    expect(await screen.findByRole('heading', { name: 'Brass valve' })).toBeTruthy()
    expect(screen.getByText('Showing 8 of 8 products')).toBeTruthy()
  })

  it('filters to low stock and shows one product history', async () => {
    const user = setup()
    await user.click(await screen.findByLabelText('Low stock only'))
    expect(screen.getAllByTestId('product')).toHaveLength(4)
    await user.click(screen.getByRole('button', { name: 'History: Copper fitting 22 mm' }))
    expect(screen.getByText('For Copper fitting 22 mm')).toBeTruthy()
    const history = within(screen.getByRole('region', { name: 'Movement history' }))
    expect(history.getAllByRole('listitem')).toHaveLength(2)
  })
})
