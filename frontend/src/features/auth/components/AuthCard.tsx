import { BoxesIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, CardContent, CardFooter } from '@/components/ui/card'

interface AuthCardProps {
  titleId: string
  title: string
  description: string
  footer: ReactNode
  children: ReactNode
}

/** Log in / register card: primary brand band, form body and a centered footer link. */
export function AuthCard({ titleId, title, description, footer, children }: AuthCardProps) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col py-4 sm:py-12">
      <Card className="gap-0 py-0">
        <div className="bg-primary px-6 py-5 text-primary-foreground">
          <p className="flex items-center gap-2.5 text-[1.0625rem] font-semibold tracking-tight">
            <span className="grid size-8 place-items-center rounded-[9px] bg-primary-foreground text-primary">
              <BoxesIcon aria-hidden className="size-[18px]" />
            </span>
            PocNet
          </p>
          <p className="mt-2.5 text-sm">Product catalog management.</p>
        </div>
        <CardContent className="px-6 pt-5 pb-6">
          <h1 id={titleId} className="text-xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">{description}</p>
          {children}
        </CardContent>
        <CardFooter className="justify-center bg-transparent px-6 py-3 text-sm text-muted-foreground">
          {footer}
        </CardFooter>
      </Card>
    </div>
  )
}
