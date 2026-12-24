import type { ReactNode } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface AuthCardProps {
  titleId: string
  title: string
  description: string
  footer: ReactNode
  children: ReactNode
}

export function AuthCard({ titleId, title, description, footer, children }: AuthCardProps) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col py-8 sm:py-16">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 id={titleId} className="text-xl font-semibold tracking-tight">
              {title}
            </h1>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">{footer}</CardFooter>
      </Card>
    </div>
  )
}
