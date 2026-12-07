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
    <div
      className={cn(
        'mx-auto w-full max-w-6xl px-3.5 py-6 sm:px-6 sm:py-8 lg:px-8',
        className,
      )}
    >
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-5 sm:mb-8 sm:flex-row sm:items-end sm:pb-6">
        <div className="min-w-0 space-y-2">
          {eyebrow ? (
            <p className="text-xs font-semibold tracking-wider text-brand-accent-text uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1
            id="page-title"
            tabIndex={-1}
            className="text-[clamp(1.5rem,1.25rem+1.2vw,2rem)] font-bold leading-tight tracking-tight text-foreground focus:outline-none"
          >
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:gap-3">
            {actions}
          </div>
        ) : null}
      </div>

      {children}
    </div>
  )
}
