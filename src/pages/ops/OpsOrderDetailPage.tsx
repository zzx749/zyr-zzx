import { Link, useParams } from 'react-router-dom'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { OrderTimeline } from '@/components/order/OrderTimeline'
import { PriceBreakdown } from '@/components/booking/PriceBreakdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateRange, formatDateTime } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'

export function OpsOrderDetailPage() {
  const { orderId } = useParams()
  const { state, currentUser } = useAppData()
  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const order = state.orders.find(
    (item) => item.id === orderId && (!campusId || item.campusId === campusId),
  )

  if (!order) {
    return (
      <EmptyState
        title="订单不存在"
        description="该订单不在当前运营范围，或已不存在。"
        action={<Link to="/ops/orders" className="text-sm font-medium text-brand-700">返回订单列表</Link>}
      />
    )
  }

  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  const tenant = state.users.find((item) => item.id === order.userId)
  const owner = state.users.find((item) => item.id === order.ownerId)
  const pickup = state.stores.find((item) => item.id === order.pickupStoreId)
  const returnStore = state.stores.find((item) => item.id === order.returnStoreId)

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Order detail"
        title={order.orderNo}
        description="运营端只读查看订单、交接与费用信息，支付和退款结果由财务权限独立控制。"
        actions={<OrderStatusBadge status={order.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">订单信息</h2>
            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div><dt className="text-ink-3">车辆</dt><dd className="mt-1 text-ink">{bike?.name}</dd></div>
              <div><dt className="text-ink-3">租期</dt><dd className="mt-1 text-ink">{formatDateRange(order.startDate, order.endDate)}</dd></div>
              <div><dt className="text-ink-3">租客</dt><dd className="mt-1 text-ink">{tenant?.name} · {tenant?.phone}</dd></div>
              <div><dt className="text-ink-3">车主</dt><dd className="mt-1 text-ink">{owner?.name} · {owner?.phone}</dd></div>
              <div><dt className="text-ink-3">取车</dt><dd className="mt-1 text-ink">{pickup?.name}</dd></div>
              <div><dt className="text-ink-3">还车</dt><dd className="mt-1 text-ink">{returnStore?.name}</dd></div>
              <div><dt className="text-ink-3">创建时间</dt><dd className="mt-1 text-ink">{formatDateTime(order.createdAt)}</dd></div>
              <div><dt className="text-ink-3">支付 / 押金</dt><dd className="mt-1 text-ink">{order.payment.status} / {order.depositStatus}</dd></div>
            </dl>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">费用明细</h2>
            <div className="mt-4"><PriceBreakdown quote={order.quote} /></div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">状态时间线</h2>
            <div className="mt-4"><OrderTimeline events={order.events} /></div>
          </section>
        </div>
        <aside className="rounded-2xl border border-line bg-white p-5 text-xs leading-6 text-ink-2">
          <h2 className="text-sm font-semibold text-ink">运营备注</h2>
          <p className="mt-3">
            当前页面用于查看与核实订单。涉及退款、结算和资金调整时，需要具备独立财务权限的运营人员处理。
          </p>
          <Link to="/ops/orders" className="mt-4 inline-block text-brand-700 hover:underline">
            返回订单列表
          </Link>
        </aside>
      </div>
    </div>
  )
}
