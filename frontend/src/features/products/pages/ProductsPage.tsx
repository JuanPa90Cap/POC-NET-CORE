import { PackageIcon, PlusIcon, SearchXIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { useProducts } from '../hooks'
import { parseListParams, toListSearch } from '../list-params'
import { ProductList } from '../components/ProductList'
import { ProductListSkeleton } from '../components/ProductListSkeleton'
import { ProductSelectionBar } from '../components/ProductSelectionBar'
import { ProductsPagination } from '../components/ProductsPagination'
import { ProductsToolbar } from '../components/ProductsToolbar'
import { QueryError, StateMessage } from '../components/StateMessage'
import type { ProductListParams } from '../types'

const NO_SELECTION: ReadonlySet<string> = new Set()

/** Selected product ids, tied to the list (page, size, search, sort) they were picked on. */
interface Selection {
  listKey: string
  ids: ReadonlySet<string>
}

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = parseListParams(searchParams)
  const { data, error, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useProducts(params)

  // S5: the selection covers the current page only. Keying it to the list params clears it on
  // any page, size, search or sort change without an effect.
  const listKey = toListSearch(params)
  const [selection, setSelection] = useState<Selection>({ listKey, ids: NO_SELECTION })
  const selected = selection.listKey === listKey ? selection.ids : NO_SELECTION
  const pageIds = data?.items.map((product) => product.id) ?? []
  const selectedPageIds = pageIds.filter((id) => selected.has(id))
  const setSelected = (ids: Iterable<string>) => {
    setSelection({ listKey, ids: new Set(ids) })
  }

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
        description="Add your first product to start building your catalog."
        action={createLink('Create product')}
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
        <ProductSelectionBar
          pageIds={pageIds}
          selectedIds={selectedPageIds}
          disabled={isPlaceholderData}
          onSelectPage={(all) => {
            setSelected(all ? pageIds : [])
          }}
          onDeleted={() => {
            setSelected([])
          }}
        />
        <ProductList
          products={data.items}
          canEdit
          isUpdating={isPlaceholderData}
          selection={{
            selectedIds: selected,
            onToggle: (id, isSelected) => {
              setSelected(
                isSelected
                  ? [...selectedPageIds, id]
                  : selectedPageIds.filter((other) => other !== id),
              )
            },
          }}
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
            'Manage your products.'
          )
        }
        // On phones the bottom tab bar carries "New product".
        actions={createLink('New product', 'hidden md:inline-flex')}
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
