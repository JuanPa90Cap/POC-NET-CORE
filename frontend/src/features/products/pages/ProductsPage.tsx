import { PackageIcon, PlusIcon, SearchXIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { useProducts } from '../hooks'
import { parseListParams, toListSearch } from '../list-params'
import { ProductList } from '../components/ProductList'
import { ProductListSkeleton } from '../components/ProductListSkeleton'
import { ProductsPagination } from '../components/ProductsPagination'
import { ProductsToolbar } from '../components/ProductsToolbar'
import { QueryError, StateMessage } from '../components/StateMessage'
import type { ProductListParams } from '../types'

export function ProductsPage() {
  const { isAuthenticated } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const params = parseListParams(searchParams)
  const { data, error, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useProducts(params)

  /** Changing the search or sort starts again from page 1. */
  const applyFilters = (changes: Partial<Pick<ProductListParams, 'search' | 'sort'>>) => {
    setSearchParams((current) => toListSearch({ ...parseListParams(current), ...changes, page: 1 }))
  }
  const clearSearch = () => {
    applyFilters({ search: '' })
  }

  const createLink = (label: string, className?: string) => (
    <Button asChild className={className}>
      <Link to="/products/new">
        <PlusIcon aria-hidden />
        {label}
      </Link>
    </Button>
  )

  let content
  if (isPending) {
    content = <ProductListSkeleton rows={Math.min(params.pageSize, 8)} />
  } else if (isError) {
    content = (
      <QueryError
        title="Couldn't load products"
        error={error}
        onRetry={() => void refetch()}
        isRetrying={isFetching}
      />
    )
  } else if (data.totalCount === 0 && params.search) {
    content = (
      <StateMessage
        icon={<SearchXIcon aria-hidden />}
        title={`No products match “${params.search}”`}
        description="Try a different name or description, or clear the search."
        action={
          <Button variant="outline" onClick={clearSearch}>
            Clear search
          </Button>
        }
      />
    )
  } else if (data.totalCount === 0) {
    content = (
      <StateMessage
        icon={<PackageIcon aria-hidden />}
        title="No products yet"
        description={
          isAuthenticated
            ? 'Add your first product to start building the catalog.'
            : 'There are no products in the catalog. Log in to add one.'
        }
        action={isAuthenticated ? createLink('Create product') : null}
      />
    )
  } else if (data.items.length === 0) {
    content = (
      <StateMessage
        title="This page is empty"
        description={`There are only ${data.totalCount} products.`}
        action={
          <Button asChild variant="outline">
            <Link to={{ search: toListSearch({ ...params, page: 1 }) }}>Go to first page</Link>
          </Button>
        }
      />
    )
  } else {
    content = (
      <>
        <ProductList
          products={data.items}
          canEdit={isAuthenticated}
          isUpdating={isPlaceholderData}
        />
        <ProductsPagination
          page={params.page}
          pageSize={params.pageSize}
          search={params.search}
          sort={params.sort}
          totalCount={data.totalCount}
          onPageSizeChange={(pageSize) => {
            setSearchParams(toListSearch({ ...params, page: 1, pageSize }))
          }}
        />
      </>
    )
  }

  return (
    <>
      <title>Products · PocNet</title>
      <PageHeader
        title="Products"
        description={
          data && !isError ? (
            <>
              <span className="tabular-nums">{data.totalCount.toLocaleString('en-US')}</span>
              {data.totalCount === 1 ? ' product' : ' products'}
              {params.search ? ' found' : ' in the catalog'}
            </>
          ) : (
            'Browse and manage the product catalog.'
          )
        }
        // On phones the bottom tab bar carries "New product".
        actions={isAuthenticated ? createLink('New product', 'hidden md:inline-flex') : null}
      />
      <ProductsToolbar
        search={params.search}
        sort={params.sort}
        onSearchChange={(search) => {
          applyFilters({ search })
        }}
        onSortChange={(sort) => {
          applyFilters({ sort })
        }}
      />
      {content}
    </>
  )
}
