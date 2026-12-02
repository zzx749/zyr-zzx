import { formatMoney } from '@/domain/money'
import { formatPlanLines } from '@/domain/pricing'
import type { PriceQuote } from '@/domain/types'
import { cn } from '@/lib/cn'

export interface PriceBreakdownProps {
  quote: PriceQuote
  className?: string
  showBaseRent?: boolean
}

export function PriceBreakdown({
  quote,
  className,
  showBaseRent = true,
}: PriceBreakdownProps) {
  return (
    <div className={cn('space-y-2.5 text-sm', className)}>
      {showBaseRent ? (
        <Row
          label="基础租金"
          hint={`日租价 × ${quote.rentalDays} 天`}
          value={formatMoney(quote.baseRentCents)}
        />
      ) : null}

      <Row
        label="套餐租金"
        hint={formatPlanLines(quote.planLines)}
        value={formatMoney(quote.rentSubtotalCents)}
      />

      {quote.packageDiscountCents > 0 ? (
        <Row
          label="套餐优惠"
          value={`-${formatMoney(quote.packageDiscountCents)}`}
          tone="discount"
        />
      ) : null}

      <Row
        label="保险"
        hint={quote.insuranceSelected ? `${quote.rentalDays} 天` : '未选择'}
        value={quote.insuranceSelected ? formatMoney(quote.insuranceCents) : '¥0'}
      />

      <Row
        label="异地还车费"
        hint={quote.oneWayFeeCents > 0 ? '取还门店不同' : '同店取还'}
        value={formatMoney(quote.oneWayFeeCents)}
      />

      {quote.couponDiscountCents > 0 ? (
        <Row
          label="优惠券"
          value={`-${formatMoney(quote.couponDiscountCents)}`}
          tone="discount"
        />
      ) : null}

      <div className="border-t border-line pt-3">
        <Row
          label="租金及服务费"
          value={formatMoney(quote.amountDueCents)}
          strong
        />
      </div>

      <Row
        label="押金"
        hint="还车或取消后模拟退还"
        value={formatMoney(quote.depositCents)}
      />

      <div className="flex items-end justify-between gap-4 border-t border-line pt-3">
        <span className="text-sm font-medium text-ink">应付合计</span>
        <span className="num text-xl font-semibold text-brand-700">
          {formatMoney(quote.totalChargeCents)}
        </span>
      </div>
    </div>
  )
}

function Row({
  label,
  hint,
  value,
  strong = false,
  tone = 'default',
}: {
  label: string
  hint?: string
  value: string
  strong?: boolean
  tone?: 'default' | 'discount'
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <span
          className={cn(
            'text-sm',
            strong ? 'font-medium text-ink' : 'text-ink-2',
          )}
        >
          {label}
        </span>
        {hint ? <span className="ml-2 text-xs text-ink-3">{hint}</span> : null}
      </div>
      <span
        className={cn(
          'num shrink-0 text-sm',
          tone === 'discount' ? 'text-brand-700' : 'text-ink',
          strong && 'font-semibold',
        )}
      >
        {value}
      </span>
    </div>
  )
}
