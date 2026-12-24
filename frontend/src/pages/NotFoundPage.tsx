import { MapPinOffIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export function NotFoundPage() {
  return (
    <>
      <title>Page not found · PocNet</title>
      <Card className="mx-auto mt-4 max-w-lg sm:mt-12">
        <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <div className="mb-1 grid size-14 place-items-center rounded-full bg-primary-soft text-primary">
            <MapPinOffIcon aria-hidden className="size-7" />
          </div>
          <p className="text-sm font-semibold text-primary tabular-nums">404</p>
          <h1 className="text-2xl font-bold tracking-tight md:text-[2rem] md:leading-10">
            Page not found
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            The page you are looking for does not exist or has been moved.
          </p>
          <Button asChild className="mt-2">
            <Link to="/products">Go to products</Link>
          </Button>
        </CardContent>
      </Card>
    </>
  )
}
