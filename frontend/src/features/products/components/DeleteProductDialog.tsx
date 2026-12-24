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
import { useDeleteProduct } from '../hooks'
import type { Product } from '../types'

interface DeleteProductDialogProps {
  product: Pick<Product, 'id' | 'name'>
  /** Called once the product is gone (deleted now, or already missing). */
  onDeleted: () => void
}

export function DeleteProductDialog({ product, onDeleted }: DeleteProductDialogProps) {
  const [open, setOpen] = useState(false)
  const deleteMutation = useDeleteProduct()
  const isPending = deleteMutation.isPending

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
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent size="sm" className="gap-5 px-6 pt-6 pb-5 shadow-md sm:max-w-sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="size-12 rounded-full bg-destructive/10 text-destructive dark:bg-destructive/20 *:[svg:not([class*='size-'])]:size-5.5">
            <Trash2Icon aria-hidden />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg font-bold">Delete product?</AlertDialogTitle>
          <AlertDialogDescription>
            &quot;{product.name}&quot; will be permanently deleted. This action cannot be undone.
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
              deleteMutation.mutate(product.id, {
                onSuccess: () => {
                  setOpen(false)
                  onDeleted()
                },
              })
            }}
          >
            {isPending ? <Spinner aria-hidden /> : null}
            Delete product
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
