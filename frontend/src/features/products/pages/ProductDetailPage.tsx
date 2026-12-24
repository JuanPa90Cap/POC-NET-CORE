import { ArrowLeftIcon, PencilIcon } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/features/auth/auth-context'
import { formatDate, formatDateTime, formatPrice } from '../format'
import { isNotFound, useProduct } from '../hooks'
import { DeleteProductDialog } from '../components/DeleteProductDialog'
import { ProductDetailSkeleton } from '../components/ProductListSkeleton'
import { ProductNotFound } from '../components/ProductNotFound'
import { QueryError } from '../components/StateMessage'
import { StockBadge, StockCount } from '../components/StockLabel'

export function ProductDetailPage() {
  const { productId = '' } = useParams()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { data: product, error, isPending, isError, isFetching, refetch } = useProduct(productId)

  if (isPending) return <ProductDetailSkeleton />
  if (isError) {
    if (isNotFound(error)) return <ProductNotFound />
    return (
      <QueryError
        title="Couldn't load the product"
        error={error}
        onRetry={() => void refetch()}
        isRetrying={isFetching}
      />
    )
  }

  return (
    <>
      <title>{`${product.name} · PocNet`}</title>
      <PageHeader
        before={
          <Button asChild variant="ghost" size="sm" className="mb-2 -ml-3 text-muted-foreground">
            <Link to="/products">
              <ArrowLeftIcon aria-hidden />
              All products
            </Link>
          </Button>
        }
        title={product.name}
        actions={
          isAuthenticated ? (
            <>
              <Button asChild variant="outline">
                <Link to={`/products/${product.id}/edit`}>
                  <PencilIcon aria-hidden />
                  Edit
                </Link>
              </Button>
              <DeleteProductDialog
                product={product}
                onDeleted={() => void navigate('/products', { replace: true })}
              />
            </>
          ) : null
        }
      />
      <Card className="max-w-3xl gap-0 py-0">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-5">
          <p className="text-xl font-bold tracking-[-0.01em] tabular-nums">
            <span className="sr-only">Price: </span>
            <span>{formatPrice(product.price)}</span>
          </p>
          <StockBadge stock={product.stock} />
        </CardContent>
        <CardContent className="flex flex-col gap-6 px-6 py-6">
          <section aria-label="Description">
            {product.description ? (
              <p className="text-sm leading-relaxed whitespace-pre-line">{product.description}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">No description.</p>
            )}
          </section>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="font-medium text-muted-foreground">Stock</dt>
            <dd>{product.stock > 0 ? <StockCount stock={product.stock} /> : '0 units'}</dd>
            <dt className="font-medium text-muted-foreground">Created</dt>
            <dd>
              <time dateTime={product.createdAtUtc}>{formatDate(product.createdAtUtc)}</time>
            </dd>
            <dt className="font-medium text-muted-foreground">Last updated</dt>
            <dd>
              {product.updatedAtUtc ? (
                <time dateTime={product.updatedAtUtc}>{formatDateTime(product.updatedAtUtc)}</time>
              ) : (
                <span className="text-muted-foreground">Never</span>
              )}
            </dd>
          </dl>
        </CardContent>
      </Card>
    </>
  )
}
