import type { TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>

/**
 * Accessible responsive textarea with minimum 16px mobile font size
 * to prevent automatic mobile browser viewport zooming.
 */
export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full min-w-0 rounded-xl border border-input bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground transition-colors sm:text-sm',
        '[@media(hover:hover)]:hover:border-foreground/45 focus-visible:border-ring aria-[invalid=true]:border-destructive',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
