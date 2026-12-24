import { PackageXIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { StateMessage } from './StateMessage'

export function ProductNotFound() {
  return (
    <>
      <title>Product not found · PocNet</title>
      <StateMessage
        asPageHeading
        icon={<PackageXIcon aria-hidden className="size-10 text-muted-foreground" />}
        title="Product not found"
        description="This product does not exist or has been deleted."
        action={
          <Button asChild>
            <Link to="/products">Back to products</Link>
          </Button>
        }
      />
    </>
  )
}
