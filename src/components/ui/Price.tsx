import { formatMoneyParts } from '@/domain/money'
import type { MoneyCents } from '@/domain/types'
import { cn } from '@/lib/cn'

export interface PriceProps {
  cents: MoneyCents
  suffix?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
  tone?: 'default' | 'brand' | 'muted'
}

const sizeStyles = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-4xl',
}

const toneStyles = {
  default: 'text-ink',
  brand: 'text-brand-700',
  muted: 'text-ink-2',
}

export function Price({
  cents,
  suffix,
  size = 'md',
  className,
  tone = 'default',
}: PriceProps) {
  const parts = formatMoneyParts(cents)

  return (
    <span
      className={cn(
        'num inline-flex items-baseline font-semibold tracking-tight',
        sizeStyles[size],
        toneStyles[tone],
        className,
      )}
    >
      <span className="mr-0.5 text-[0.72em] font-medium">{parts.symbol}</span>
      {parts.integer}
      {parts.decimal ? (
        <span className="text-[0.72em] font-medium">{parts.decimal}</span>
      ) : null}
      {suffix ? (
        <span className="ml-1 text-xs font-normal text-ink-3">{suffix}</span>
      ) : null}
    </span>
  )
}
