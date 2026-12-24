import { useId } from 'react'
import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/card'
import { getErrorMessage } from '@/lib/api'
import { ProductForm } from '../components/ProductForm'
import { useCreateProduct } from '../hooks'
import { EMPTY_PRODUCT_FORM } from '../schemas'

export function ProductCreatePage() {
  const titleId = useId()
  const navigate = useNavigate()
  const createMutation = useCreateProduct()

  return (
    <>
      <title>New product · PocNet</title>
      <PageHeader
        titleId={titleId}
        title="New product"
        description="Add a product to the catalog."
      />
      <Card className="max-w-2xl gap-0 py-0">
        <ProductForm
          labelledBy={titleId}
          defaultValues={EMPTY_PRODUCT_FORM}
          submitLabel="Create product"
          cancelTo="/products"
          isPending={createMutation.isPending}
          errorMessage={createMutation.isError ? getErrorMessage(createMutation.error) : null}
          onSubmit={(input) => {
            createMutation.mutate(input, {
              onSuccess: (product) => void navigate(`/products/${product.id}`),
            })
          }}
        />
      </Card>
    </>
  )
}
