import { AlertCircle } from 'lucide-react'
import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type InputProps = InputHTMLAttributes<HTMLInputElement>

export function Input({ className, type = 'text', ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        'flex min-h-11 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-base text-foreground placeholder:text-muted-foreground transition-colors sm:text-sm',
        'hover:border-foreground/45 focus-visible:border-ring aria-invalid:border-destructive',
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
}

/**
 * Labeled input group connecting `<label htmlFor>` and `aria-describedby`
 * for accessible hints and error descriptions.
 */
export function InputField({
  id,
  label,
  hint,
  error,
  required,
  containerClassName,
  className,
  ...props
}: InputFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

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

      <Input
        id={inputId}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={className}
        {...props}
      />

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
