import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

export interface MobileNavItem {
  label: string
  to: string
  icon: LucideIcon
  state?: unknown
  end?: boolean
  emphasis?: boolean
}

export interface MobileBottomNavProps {
  items: readonly MobileNavItem[]
  ariaLabel?: string
}

/**
 * Fixed native-app-like bottom navigation bar for viewports < 768px (`md:hidden`).
 * Supports safe-area insets, >= 44x44px touch targets, and non-color active state cues.
 */
export function MobileBottomNav({
  items,
  ariaLabel = 'Mobile navigation',
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 items-stretch">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <li key={`${item.label}-${item.to}`} className="min-w-0">
              <NavLink
                to={item.to}
                state={item.state}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative flex min-h-13 w-full flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] leading-tight touch-manipulation transition-colors active:bg-accent/60',
                    isActive
                      ? 'font-semibold text-brand-accent-text'
                      : 'font-medium text-muted-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex h-7 w-11 items-center justify-center rounded-full transition-colors',
                        isActive
                          ? 'border border-brand-accent-border bg-brand-accent-subtle text-brand-accent-text'
                          : item.emphasis
                            ? 'border border-border bg-card text-foreground'
                            : 'text-current',
                      )}
                    >
                      <Icon className="size-4.5 shrink-0" />
                    </span>
                    <span className="max-w-full truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
