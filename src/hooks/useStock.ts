import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Repository } from '../lib/repository.ts'
import type { MovementInput, ProductInput } from '../lib/types.ts'

export function useStock(repo: Repository) {
  const client = useQueryClient()
  const session = useQuery({ queryKey: ['stock', 'session'], queryFn: () => repo.start().then(() => true), staleTime: Infinity })
  const products = useQuery({ queryKey: ['stock', 'products'], queryFn: () => repo.products(), enabled: session.isSuccess })
  const movements = useQuery({ queryKey: ['stock', 'movements'], queryFn: () => repo.movements(), enabled: session.isSuccess })
  const onSuccess = () => client.invalidateQueries({ queryKey: ['stock'] })
  return {
    loading: session.isPending || products.isPending || movements.isPending,
    error: session.error ?? products.error ?? movements.error,
    retry: () => (session.isError ? session.refetch() : onSuccess()),
    products: products.data ?? [],
    movements: movements.data ?? [],
    save: useMutation({ mutationFn: ({ input, id }: { input: ProductInput; id?: string }) => repo.saveProduct(input, id), onSuccess }),
    remove: useMutation({ mutationFn: (id: string) => repo.deleteProduct(id), onSuccess }),
    move: useMutation({ mutationFn: (input: MovementInput) => repo.addMovement(input), onSuccess }),
    reset: useMutation({ mutationFn: () => repo.resetDemo(), onSuccess }),
  }
}
