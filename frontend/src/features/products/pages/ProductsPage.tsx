import { PackageIcon } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent } from '@/components/ui/card'

/** Placeholder until the product catalog screens are implemented. */
export function ProductsPage() {
  return (
    <>
      <title>Products · PocNet</title>
      <PageHeader title="Products" description="Browse and manage the product catalog." />
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <PackageIcon aria-hidden className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">The product catalog will appear here.</p>
        </CardContent>
      </Card>
    </>
  )
}
