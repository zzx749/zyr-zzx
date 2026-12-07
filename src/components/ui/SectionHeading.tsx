import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface SectionHeadingProps {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  align?: 'left' | 'center'
  variant?: 'default' | 'brand' | 'compact'
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  variant = 'default',
  className,
}: SectionHeadingProps) {
  const isBrand = variant === 'brand'
  const isCompact = variant === 'compact'
  // Decorative English kickers are retired; keep only meaningful (Chinese) labels.
  const visibleEyebrow =
    eyebrow && !/^[\x20-\x7e]+$/.test(eyebrow.trim()) ? eyebrow : undefined

  return (
    <div
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        align === 'center' && 'sm:flex-col sm:items-center sm:text-center',
        className,
      )}
    >
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {visibleEyebrow ? (
          <p
            className={cn(
              'mb-2 text-xs font-medium text-brand-700',
              isBrand && 'text-ink-3',
            )}
          >
            {visibleEyebrow}
          </p>
        ) : null}
        <h2
          className={cn(
            'font-semibold tracking-tight text-ink',
            isBrand
              ? 'font-display text-3xl leading-[1.15] sm:text-[2.25rem]'
              : isCompact
                ? 'text-xl sm:text-2xl'
                : 'text-3xl sm:text-4xl',
          )}
        >
          {title}
        </h2>
        {description ? (
          <p
            className={cn(
              'mt-3 text-sm leading-7 text-ink-2 sm:text-base',
              isCompact && 'sm:text-sm',
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
