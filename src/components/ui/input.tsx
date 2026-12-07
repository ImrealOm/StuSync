import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type InputProps = InputHTMLAttributes<HTMLInputElement>

export function Input({ className, type = 'text', ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        'flex min-h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3.5 py-2 text-base text-foreground placeholder:text-muted-foreground transition-colors sm:text-sm',
        '[@media(hover:hover)]:hover:border-foreground/45 focus-visible:border-ring aria-[invalid=true]:border-destructive',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export interface InputFieldProps extends InputProps {
  label: string
  hint?: string
  error?: string
  containerClassName?: string
  showPasswordToggle?: boolean
}

/**
 * Labeled input group connecting `<label htmlFor>` and `aria-describedby`
 * with accessible hint placement above the input and optional password reveal toggle.
 */
export function InputField({
  id,
  label,
  hint,
  error,
  required,
  containerClassName,
  className,
  type = 'text',
  showPasswordToggle = false,
  ...props
}: InputFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  const [revealed, setRevealed] = useState(false)
  const canTogglePassword = showPasswordToggle && type === 'password'
  const effectiveType = canTogglePassword && revealed ? 'text' : type

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      <label
        htmlFor={inputId}
        className="text-sm font-medium text-foreground select-none"
      >
        {label}
        {required ? (
          <span className="ms-1 text-brand-accent-text" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}

      <div className="relative">
        <Input
          id={inputId}
          type={effectiveType}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={cn(canTogglePassword && 'pe-12', className)}
          {...props}
        />

        {canTogglePassword ? (
          <button
            type="button"
            aria-pressed={revealed}
            aria-label={revealed ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            onClick={() => setRevealed((prev) => !prev)}
            className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground active:bg-accent focus-visible:outline-2 focus-visible:outline-ring absolute inset-y-0 end-0 my-auto cursor-pointer sm:size-9 sm:end-1"
          >
            {revealed ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive"
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}
