import type { HTMLAttributes, Ref } from 'react'
import { SpotlightOverlay } from '@/components/ui/mouse-spotlight'
import { cn } from '@/lib/utils'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
  spotlight?: boolean
  spotlightRadius?: number
  spotlightIntensity?: 'subtle' | 'medium'
}

export function Card({
  className,
  interactive = false,
  spotlight = false,
  spotlightRadius = 170,
  spotlightIntensity = 'subtle',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card text-card-foreground',
        interactive
          ? 'surface-card-interactive [@media(hover:hover)]:hover:border-foreground/25'
          : 'surface-card',
        spotlight && 'relative isolate overflow-hidden',
        className,
      )}
      {...props}
    >
      {spotlight ? (
        <SpotlightOverlay
          radius={spotlightRadius}
          intensity={spotlightIntensity}
        />
      ) : null}
      {children}
    </div>
  )
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1.5 p-4 sm:p-6', className)} {...props} />
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: 'h2' | 'h3' | 'h4'
  ref?: Ref<HTMLHeadingElement>
}

export function CardTitle({ as: Heading = 'h3', className, ...props }: CardTitleProps) {
  return (
    <Heading
      className={cn(
        'text-base font-semibold leading-snug tracking-tight text-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-sm leading-relaxed text-muted-foreground', className)}
      {...props}
    />
  )
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-4 pb-4 sm:px-6 sm:pb-6', className)} {...props} />
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center gap-3 border-t border-border px-4 py-3.5 sm:px-6 sm:py-4', className)}
      {...props}
    />
  )
}
