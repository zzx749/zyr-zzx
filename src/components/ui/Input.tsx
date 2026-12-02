import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  leadingIcon?: ReactNode
  trailing?: ReactNode
  containerClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    hint,
    error,
    leadingIcon,
    trailing,
    className,
    containerClassName,
    required,
    ...props
  },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
      ) : null}

      <div className="relative">
        {leadingIcon ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3">
            {leadingIcon}
          </span>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-12 w-full rounded-control border bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink-3/70',
            'border-line hover:border-line-strong focus:border-brand-500',
            'disabled:cursor-not-allowed disabled:bg-warm-100 disabled:text-ink-3',
            leadingIcon && 'pl-10',
            trailing && 'pr-10',
            error && 'border-danger focus:border-danger',
            className,
          )}
          {...props}
        />

        {trailing ? (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3">
            {trailing}
          </span>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="flex items-center gap-1 text-xs text-danger">
          <AlertCircle size={13} />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs leading-5 text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
