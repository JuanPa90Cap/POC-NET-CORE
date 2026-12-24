import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

/** Placeholder cards laid out like `ProductList`. */
export function ProductListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading products">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: rows }, (_, index) => (
          <Card key={index} className="gap-3 p-4">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="hidden h-3 w-full sm:block" />
            <div className="mt-2 flex items-center justify-between border-t pt-3">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="size-8 rounded-full" />
            </div>
            <Skeleton className="h-3 w-28" />
          </Card>
        ))}
      </div>
    </div>
  )
}

export function ProductDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading product" className="flex flex-col gap-6">
      <Skeleton className="h-9 w-1/2" />
      <Card className="max-w-3xl gap-4 p-6">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
    </div>
  )
}
