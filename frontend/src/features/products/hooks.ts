import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, getErrorMessage } from '@/lib/api'
import {
  bulkDeleteProducts,
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from './api'
import { productKeys } from './query-keys'
import type { Product, ProductInput, ProductListParams } from './types'

/** Form errors are shown inline; only unexpected failures (network, 5xx) also raise a toast. */
function toastUnexpected(error: unknown): void {
  if (!(error instanceof ApiError) || error.status === 0 || error.status >= 500) {
    toast.error(getErrorMessage(error))
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: ({ signal }) => listProducts(params, signal),
    // Keep the current results on screen while the next page, search or sort loads.
    placeholderData: keepPreviousData,
  })
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: ({ signal }) => getProduct(id, signal),
  })
}

export function useCreateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createProduct,
    onSuccess: async (product) => {
      queryClient.setQueryData(productKeys.detail(product.id), product)
      toast.success('Product created.')
      await queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
    onError: toastUnexpected,
  })
}

export function useUpdateProduct(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProductInput) => updateProduct(id, input),
    onSuccess: async (product: Product) => {
      queryClient.setQueryData(productKeys.detail(id), product)
      toast.success('Product updated.')
      await queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
    onError: toastUnexpected,
  })
}

/** Resolves to `'missing'` when the product was already gone (404), which callers treat as done. */
export function useDeleteProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string): Promise<'deleted' | 'missing'> => {
      try {
        await deleteProduct(id)
        return 'deleted'
      } catch (error) {
        if (isNotFound(error)) return 'missing'
        throw error
      }
    },
    onSuccess: async (result, id) => {
      if (result === 'deleted') toast.success('Product deleted.')
      else toast.info('This product no longer exists.')
      // The detail page may still be mounted: mark it stale without refetching a 404.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.detail(id), refetchType: 'none' }),
        queryClient.invalidateQueries({ queryKey: productKeys.lists() }),
      ])
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

export function useBulkDeleteProducts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: bulkDeleteProducts,
    onSuccess: async ({ deletedCount }, ids) => {
      if (deletedCount === 0) toast.info('No products were deleted.')
      else toast.success(`Deleted ${deletedCount} ${deletedCount === 1 ? 'product' : 'products'}.`)
      // Same as a single delete: mark details stale without refetching a 404.
      await Promise.all([
        ...ids.map((id) =>
          queryClient.invalidateQueries({ queryKey: productKeys.detail(id), refetchType: 'none' }),
        ),
        queryClient.invalidateQueries({ queryKey: productKeys.lists() }),
      ])
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}
