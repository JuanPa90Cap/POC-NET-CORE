import { BulkDeleteProductsDialog } from './BulkDeleteProductsDialog'
import { SelectCheckbox } from './SelectCheckbox'

interface ProductSelectionBarProps {
  /** Ids of the products on the current page, in display order. */
  pageIds: string[]
  /** Selected ids on the current page, in display order. */
  selectedIds: string[]
  disabled?: boolean
  onSelectPage: (selected: boolean) => void
  onDeleted: () => void
}

/** "Select all" for the current page plus "Delete selected (n)" once something is selected. */
export function ProductSelectionBar({
  pageIds,
  selectedIds,
  disabled = false,
  onSelectPage,
  onDeleted,
}: ProductSelectionBarProps) {
  const count = selectedIds.length
  const allSelected = pageIds.length > 0 && count === pageIds.length

  return (
    <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-3 text-sm">
      <div className="flex items-center gap-3">
        <label className="flex min-h-10 cursor-pointer items-center gap-2">
          <SelectCheckbox
            aria-label="Select all products on this page"
            checked={allSelected}
            indeterminate={count > 0 && !allSelected}
            disabled={disabled}
            onCheckedChange={() => {
              onSelectPage(!allSelected)
            }}
          />
          Select all
        </label>
        <span className="text-muted-foreground tabular-nums" aria-live="polite">
          {count > 0 ? `${count} selected` : ''}
        </span>
      </div>
      {count > 0 ? <BulkDeleteProductsDialog ids={selectedIds} onDeleted={onDeleted} /> : null}
    </div>
  )
}
