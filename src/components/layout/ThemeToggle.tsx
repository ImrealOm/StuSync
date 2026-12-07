import { Monitor, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'
import type { ThemePreference } from '@/lib/theme'
import { cn } from '@/lib/utils'

export interface ThemeToggleProps {
  variant?: 'icon' | 'segmented'
  className?: string
}

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference
  label: string
  icon: typeof Moon
}> = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
]

/**
 * Reusable theme switcher supporting compact icon toggling (header)
 * and a 3-state segmented control (Dark / Light / System).
 */
export function ThemeToggle({ variant = 'icon', className }: ThemeToggleProps) {
  const { preference, resolvedTheme, setTheme, toggleTheme } = useTheme()

  if (variant === 'segmented') {
    return (
      <div
        role="group"
        aria-label="Color theme"
        className={cn(
          'inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-background p-1',
          className,
        )}
      >
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon
          const isActive = preference === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setTheme(option.value)}
              className={cn(
                'inline-flex min-h-11 items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-medium touch-manipulation transition-colors cursor-pointer sm:min-h-8 sm:px-2.5 sm:py-1',
                isActive
                  ? 'bg-card text-foreground border border-border'
                  : 'text-muted-foreground [@media(hover:hover)]:hover:text-foreground border border-transparent',
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{option.label}</span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      className={className}
      aria-label={
        resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      }
    >
      {resolvedTheme === 'dark' ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </Button>
  )
}
