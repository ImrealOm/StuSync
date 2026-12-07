import { useEffect, type ReactNode } from 'react'
import { siteConfig } from '@/config/site'

export interface DashboardPageHeaderProps {
  title: string
  eyebrow?: string
  description?: string
  actions?: ReactNode
}

/**
 * Consistent single-H1 header for authenticated workspace views.
 * Also sets the skip-link target `#dashboard-page-title` and updates `document.title`.
 */
export function DashboardPageHeader({
  title,
  eyebrow,
  description,
  actions,
}: DashboardPageHeaderProps) {
  useEffect(() => {
    document.title = `${title} | ${siteConfig.name}`
  }, [title])

  return (
    <div className="mb-5 flex flex-col justify-between gap-4 border-b border-border pb-4 sm:mb-6 sm:flex-row sm:items-end sm:pb-5">
      <div className="min-w-0 space-y-1.5">
        {eyebrow ? (
          <p className="text-xs font-semibold tracking-wider text-brand-accent-text uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1
          id="dashboard-page-title"
          tabIndex={-1}
          className="font-heading text-[clamp(1.45rem,1.2rem+1.1vw,1.875rem)] font-bold leading-tight tracking-tight text-foreground focus:outline-none"
        >
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          {actions}
        </div>
      ) : null}
    </div>
  )
}
