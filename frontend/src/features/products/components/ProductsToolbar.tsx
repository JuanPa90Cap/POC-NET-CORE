import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { isProductSort, MAX_SEARCH_LENGTH, SORT_OPTIONS } from '../list-params'
import type { ProductSort } from '../types'

const SEARCH_DEBOUNCE_MS = 300

interface ProductsToolbarProps {
  /** Applied (URL) search term. */
  search: string
  sort: ProductSort
  onSearchChange: (search: string) => void
  onSortChange: (sort: ProductSort) => void
}

/**
 * Search box (debounced into the URL, Enter applies at once) and sort select.
 * Stacked on phones, inline from `sm` up.
 */
export function ProductsToolbar({
  search,
  sort,
  onSearchChange,
  onSortChange,
}: ProductsToolbarProps) {
  const searchId = useId()
  const sortId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(search)
  const [appliedSearch, setAppliedSearch] = useState(search)

  // The URL changed from elsewhere (e.g. "Clear search", back button): show its term.
  if (search !== appliedSearch) {
    setAppliedSearch(search)
    if (draft.trim() !== search) setDraft(search)
  }

  const apply = useEffectEvent((term: string) => {
    onSearchChange(term)
  })

  useEffect(() => {
    const term = draft.trim()
    if (term === search) return
    const timer = setTimeout(() => {
      apply(term)
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [draft, search])

  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <form
        role="search"
        className="relative w-full sm:max-w-sm"
        onSubmit={(event) => {
          event.preventDefault()
          const term = draft.trim()
          if (term !== search) onSearchChange(term)
        }}
      >
        <label htmlFor={searchId} className="sr-only">
          Search products
        </label>
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          id={searchId}
          type="search"
          value={draft}
          maxLength={MAX_SEARCH_LENGTH}
          placeholder="Search by name or description"
          autoComplete="off"
          onChange={(event) => {
            setDraft(event.target.value)
          }}
          className="pr-10 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {draft ? (
          <button
            type="button"
            aria-label="Clear search term"
            onClick={() => {
              setDraft('')
              if (search) onSearchChange('')
              inputRef.current?.focus()
            }}
            className="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <XIcon aria-hidden className="size-4" />
          </button>
        ) : null}
      </form>
      <div className="flex items-center gap-2 text-sm">
        <label htmlFor={sortId} className="shrink-0 text-muted-foreground">
          Sort by
        </label>
        <select
          id={sortId}
          value={sort}
          onChange={(event) => {
            const value = event.target.value
            if (isProductSort(value)) onSortChange(value)
          }}
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:w-auto dark:bg-input/30"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
