import { Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useBulkDeleteProducts } from '../hooks'

interface BulkDeleteProductsDialogProps {
  /** Selected product ids (current page only, so at most 100). */
  ids: string[]
  /** Called after the request succeeded; the list is refreshed by the hook. */
  onDeleted: () => void
}

/** "Delete selected (n)" button with its confirmation; failures keep the dialog and selection. */
export function BulkDeleteProductsDialog({ ids, onDeleted }: BulkDeleteProductsDialogProps) {
  const [open, setOpen] = useState(false)
  const bulkDelete = useBulkDeleteProducts()
  const isPending = bulkDelete.isPending
  const count = ids.length
  const noun = count === 1 ? 'product' : 'products'

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) setOpen(next)
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
          <Trash2Icon aria-hidden />
          {`Delete selected (${count})`}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent size="sm" className="gap-5 px-6 pt-6 pb-5 shadow-md sm:max-w-sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="size-12 rounded-full bg-destructive/10 text-destructive dark:bg-destructive/20 *:[svg:not([class*='size-'])]:size-5.5">
            <Trash2Icon aria-hidden />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg font-bold">{`Delete ${count} ${noun}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {count === 1 ? 'The selected product' : `The ${count} selected products`} will be
            permanently deleted. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mx-0 mb-0 border-t-0 bg-transparent p-0">
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive-solid"
            disabled={isPending}
            onClick={(event) => {
              // Keep the dialog open until the request settles.
              event.preventDefault()
              bulkDelete.mutate(ids, {
                onSuccess: () => {
                  setOpen(false)
                  onDeleted()
                },
              })
            }}
          >
            {isPending ? <Spinner aria-hidden /> : null}
            {count === 1 ? 'Delete product' : 'Delete products'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
