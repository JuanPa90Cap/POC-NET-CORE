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
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete product?</AlertDialogTitle>
          <AlertDialogDescription>
            &quot;{product.name}&quot; will be permanently deleted. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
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
