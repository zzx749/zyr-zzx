import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminPaymentsPage() {
  const { state } = useAppData()
  const orders = state.orders.filter((order) => order.payment.status !== 'UNPAID')

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Payments"
        title="支付管理"
        description="查看全平台模拟支付记录、支付状态与订单金额。演示环境不产生真实资金流水。"
        actions={<Badge tone="brand">{orders.length} 笔支付记录</Badge>}
      />
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="hidden grid-cols-[1.1fr_1.2fr_1fr_0.8fr_0.8fr] gap-4 border-b border-line bg-warm-50 px-5 py-3 text-[11px] font-medium text-ink-3 lg:grid">
          <span>订单</span>
          <span>车辆 / 租期</span>
          <span>用户</span>
          <span>金额</span>
          <span>状态</span>
        </div>
        {orders.map((order) => {
          const bike = state.bikes.find((item) => item.id === order.bikeModelId)
          const user = state.users.find((item) => item.id === order.userId)
          return (
            <div key={order.id} className="grid gap-3 border-b border-line px-5 py-4 text-xs last:border-0 lg:grid-cols-[1.1fr_1.2fr_1fr_0.8fr_0.8fr] lg:items-center">
              <p className="num text-ink">{order.orderNo}</p>
              <div>
                <p className="font-medium text-ink">{bike?.name}</p>
                <p className="mt-0.5 text-ink-3">{formatDateRange(order.startDate, order.endDate)}</p>
              </div>
              <p className="text-ink-2">{user?.name} · {user?.phone}</p>
              <div>
                <p className="num text-ink">{formatMoney(order.payment.amountPaidCents)}</p>
                <p className="mt-0.5 text-ink-3">押金 {formatMoney(order.quote.depositCents)}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                <OrderStatusBadge status={order.status} />
                <Badge tone={order.payment.status === 'REFUNDED' ? 'danger' : order.payment.status === 'PAID' ? 'success' : 'warning'}>
                  {order.payment.status}
                </Badge>
              </div>
            </div>
          )
        })}
        {orders.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-3">暂无支付记录</p>
        ) : null}
      </div>
    </div>
  )
}
