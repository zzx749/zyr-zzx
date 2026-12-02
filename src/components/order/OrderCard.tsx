import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import type { Order } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

export function OrderCard({ order }: { order: Order }) {
  const { state } = useAppData()
  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  const pickupStore = state.stores.find((item) => item.id === order.pickupStoreId)
  const returnStore = state.stores.find((item) => item.id === order.returnStoreId)

  return (
    <Link
      to={`/account/orders/${order.id}`}
      className="group block overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand-200 hover:shadow-card"
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
            {order.orderNo}
          </p>
          <p className="mt-1 text-xs text-ink-3">
            下单时间 {new Date(order.createdAt).toLocaleString('zh-CN')}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="flex gap-4 p-5">
        <div className="flex size-24 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
          <img
            src={bike?.coverImage ?? '/images/bike-placeholder.svg'}
            alt={bike?.name ?? '车型'}
            className="h-full w-full object-contain"
            loading="lazy"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-ink">
                {bike?.name ?? '车型信息'}
              </h3>
              <p className="mt-1 text-sm text-ink-2">
                {formatDateRange(order.startDate, order.endDate)} ·{' '}
                {order.rentalDays} 天
              </p>
            </div>
            <span className="num text-lg font-semibold text-ink">
              {formatMoney(order.quote.totalChargeCents)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-3">
            <Badge tone="neutral">
              {pickupStore?.name ?? '取车门店'} → {returnStore?.name ?? '还车门店'}
            </Badge>
            <Badge tone="outline">押金 {formatMoney(order.quote.depositCents)}</Badge>
          </div>

          <div className="mt-4 flex items-center justify-end gap-1 text-xs font-medium text-brand-700">
            查看订单详情
            <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </Link>
  )
}
