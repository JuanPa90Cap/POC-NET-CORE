import { useId } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { getErrorMessage } from '@/lib/api'
import { ProductForm } from '../components/ProductForm'
import { ProductDetailSkeleton } from '../components/ProductListSkeleton'
import { ProductNotFound } from '../components/ProductNotFound'
import { QueryError } from '../components/StateMessage'
import { isNotFound, useProduct, useUpdateProduct } from '../hooks'
import { toFormValues } from '../schemas'

export function ProductEditPage() {
  const titleId = useId()
  const { productId = '' } = useParams()
  const navigate = useNavigate()
  const { data: product, error, isPending, isError, isFetching, refetch } = useProduct(productId)
  const updateMutation = useUpdateProduct(productId)

  if (isError && isNotFound(error)) return <ProductNotFound />

  const detailPath = `/products/${productId}`

  return (
    <>
      <title>Edit product · PocNet</title>
      <PageHeader titleId={titleId} title="Edit product" description={product?.name} />
      {isPending ? (
        <ProductDetailSkeleton />
      ) : isError ? (
        <QueryError
          title="Couldn't load the product"
          error={error}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : (
        <Card className="max-w-2xl">
          <CardContent>
            <ProductForm
              key={product.id}
              labelledBy={titleId}
              defaultValues={toFormValues(product)}
              submitLabel="Save changes"
              cancelTo={detailPath}
              isPending={updateMutation.isPending}
              errorMessage={updateMutation.isError ? getErrorMessage(updateMutation.error) : null}
              onSubmit={(input) => {
                updateMutation.mutate(input, {
                  onSuccess: () => void navigate(detailPath),
                })
              }}
            />
          </CardContent>
        </Card>
      )}
    </>
  )
}
