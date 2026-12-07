import type { SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>

/**
 * Accessible responsive select control with minimum 16px mobile font size
 * to prevent automatic iOS/mobile browser viewport zooming, plus 44px+ height.
 */
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'min-h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 py-2 text-base text-foreground touch-manipulation transition-colors sm:text-sm',
        '[@media(hover:hover)]:hover:border-foreground/45 focus-visible:border-ring aria-[invalid=true]:border-destructive',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}
