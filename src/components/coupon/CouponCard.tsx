import type { Coupon } from '@/domain/types'
import { getCouponValueLabel } from '@/domain/coupon'
import { formatDateLabel } from '@/domain/dates'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

export interface CouponCardProps {
  coupon: Coupon
  actionLabel?: string
  onAction?: (coupon: Coupon) => void
  disabled?: boolean
  statusLabel?: string
}

export function CouponCard({
  coupon,
  actionLabel,
  onAction,
  disabled = false,
  statusLabel,
}: CouponCardProps) {
  return (
    <article className="relative flex overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex w-28 shrink-0 flex-col items-center justify-center bg-brand-50 px-3 text-center text-brand-800">
        <span className="text-2xl font-semibold tracking-tight">
          {getCouponValueLabel(coupon)}
        </span>
        <span className="mt-1 text-[11px] text-brand-700/80">优惠券</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">{coupon.title}</h3>
            <p className="mt-1 text-xs leading-5 text-ink-2">{coupon.description}</p>
          </div>
          {statusLabel ? <Badge tone="neutral">{statusLabel}</Badge> : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
          <span>券码 {coupon.code}</span>
          <span>
            有效期至 {formatDateLabel(coupon.validTo.slice(0, 10))}
          </span>
        </div>

        {actionLabel && onAction ? (
          <div className="mt-4">
            <Button
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={() => onAction(coupon)}
            >
              {actionLabel}
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  )
}
