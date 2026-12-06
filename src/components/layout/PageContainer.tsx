import { useEffect, type ReactNode } from 'react'
import { siteConfig } from '@/config/site'
import { cn } from '@/lib/utils'

export interface PageContainerProps {
  title: string
  documentTitle?: string
  eyebrow?: string
  description?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * Standard responsive content container providing consistent spacing,
 * single-H1 heading hierarchy, skip-link target, and SPA document title updates.
 */
export function PageContainer({
  title,
  documentTitle,
  eyebrow,
  description,
  actions,
  children,
  className,
}: PageContainerProps) {
  useEffect(() => {
    const resolvedTitle = documentTitle ?? `${title} | ${siteConfig.name}`
    document.title = resolvedTitle
  }, [documentTitle, title])

  return (
    <div className={cn('mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8', className)}>
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          {eyebrow ? (
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1
            id="page-title"
            tabIndex={-1}
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl focus:outline-none"
          >
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
      </div>

      {children}
    </div>
  )
}
