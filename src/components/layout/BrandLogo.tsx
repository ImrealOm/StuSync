import { Link } from 'react-router-dom'
import { siteConfig } from '@/config/site'
import { cn } from '@/lib/utils'

export interface BrandLogoProps {
  showTagline?: boolean
  compactOnTiny?: boolean
  className?: string
}

/**
 * Minimalist monochrome StuSync logo mark + Space Grotesk wordmark.
 */
export function BrandLogo({
  showTagline = false,
  compactOnTiny = false,
  className,
}: BrandLogoProps) {
  return (
    <Link
      to="/"
      aria-label={compactOnTiny ? siteConfig.name : undefined}
      className={cn(
        'inline-flex items-center gap-2 rounded-xl py-1 text-foreground no-underline transition-opacity [@media(hover:hover)]:hover:opacity-90 sm:gap-2.5',
        className,
      )}
    >
      <span className="relative flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-border bg-[#18181B] text-[#FAFAFA]">
        <svg
          className="size-4"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 9.5L12 5.5L20 9.5L12 13.5L4 9.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 11.5V16.2C7.5 17.5 9.5 18.6 12 18.6C14.5 18.6 16.5 17.5 16.5 16.2V11.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19.5" cy="15.5" r="2" fill="#A3E635" />
        </svg>
      </span>
      <span
        className={cn(
          'flex-col leading-none',
          compactOnTiny ? 'hidden min-[360px]:flex' : 'flex',
        )}
      >
        <span className="font-heading text-base font-bold tracking-tight text-foreground">
          {siteConfig.name}
        </span>
        {showTagline ? (
          <span className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            {siteConfig.tagline}
          </span>
        ) : null}
      </span>
    </Link>
  )
}
