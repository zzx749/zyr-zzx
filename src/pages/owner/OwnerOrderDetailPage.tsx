import { useParams, Link } from 'react-router-dom'
import { Check, RotateCcw, X } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { OrderTimeline } from '@/components/order/OrderTimeline'
import { PriceBreakdown } from '@/components/booking/PriceBreakdown'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange, formatDateTime } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function OwnerOrderDetailPage() {
  const { orderId } = useParams()
  const {
    state,
    currentUser,
    confirmOrder,
    ownerRejectOrder,
    pickupOrder,
    confirmReturnByStore,
    approveExtension,
  } = useAppData()
  const { toast } = useToast()
  const order = state.orders.find(
    (item) => item.id === orderId && item.ownerId === currentUser?.id,
  )

  if (!currentUser) return null
  if (!order) {
    return (
      <EmptyState
        title="订单不存在"
        description="该订单不属于当前车主，或已被删除。"
        action={<Link to="/owner/orders" className="text-sm font-medium text-brand-700">返回订单列表</Link>}
      />
    )
  }

  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  const pendingExtension = order.extensionRequests.find((item) => item.status === 'PENDING')
  const pickupStore = state.stores.find((item) => item.id === order.pickupStoreId)
  const returnStore = state.stores.find((item) => item.id === order.returnStoreId)

  const run = (label: string, action: () => { ok: boolean; message?: string }) => {
    const result = action()
    toast({
      title: result.ok ? label : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Owner order detail"
        title={order.orderNo}
        description="查看租客信息、交接门店、费用与订单时间线。"
        actions={<OrderStatusBadge status={order.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5">
            <div className="flex gap-4">
              <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
                <img src={bike?.coverImage ?? '/images/bike-placeholder.svg'} alt={bike?.name ?? '车辆'} className="h-full w-full object-contain" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">{bike?.name}</h2>
                <p className="mt-1 text-xs text-ink-3">
                  {formatDateRange(order.startDate, order.endDate)} · {order.rentalDays} 天
                </p>
                <p className="mt-1 text-xs text-ink-3">{pickupStore?.name} → {returnStore?.name}</p>
                <p className="mt-2 text-sm font-medium text-brand-700">{formatMoney(order.quote.amountDueCents)}</p>
              </div>
            </div>
            <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-xs sm:grid-cols-2">
              <div><dt className="text-ink-3">租客</dt><dd className="mt-1 text-ink">{order.renter.name}</dd></div>
              <div><dt className="text-ink-3">手机号</dt><dd className="mt-1 text-ink">{order.renter.phone}</dd></div>
              <div><dt className="text-ink-3">创建时间</dt><dd className="mt-1 text-ink">{formatDateTime(order.createdAt)}</dd></div>
              <div><dt className="text-ink-3">支付 / 押金</dt><dd className="mt-1 text-ink">{order.payment.status} / {order.depositStatus}</dd></div>
            </dl>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">费用明细</h2>
            <div className="mt-4"><PriceBreakdown quote={order.quote} /></div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">订单时间线</h2>
            <div className="mt-4"><OrderTimeline events={order.events} /></div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">订单操作</h2>
            <div className="mt-4 space-y-2">
              {order.status === 'PENDING_CONFIRMATION' ? (
                <>
                  <Button fullWidth onClick={() => run('已接受租赁申请', () => confirmOrder(order.id))} iconLeft={<Check size={15} />}>
                    接受申请
                  </Button>
                  <Button fullWidth variant="danger" onClick={() => run('已拒绝租赁申请', () => ownerRejectOrder(order.id, '车主拒绝租赁申请'))} iconLeft={<X size={15} />}>
                    拒绝申请
                  </Button>
                </>
              ) : null}
              {order.status === 'AWAITING_PICKUP' ? (
                <Button fullWidth onClick={() => run('已确认交车', () => pickupOrder(order.id))} iconLeft={<Check size={15} />}>
                  确认交车
                </Button>
              ) : null}
              {pendingExtension ? (
                <Button fullWidth variant="secondary" onClick={() => run('已通过续租', () => approveExtension(order.id, pendingExtension.id))} iconLeft={<RotateCcw size={15} />}>
                  通过续租
                </Button>
              ) : null}
              {order.status === 'RETURN_REQUESTED' ? (
                <Button fullWidth onClick={() => run('已确认还车', () => confirmReturnByStore(order.id))} iconLeft={<Check size={15} />}>
                  确认还车
                </Button>
              ) : null}
              <Link to="/owner/orders" className="block pt-2 text-center text-xs text-ink-3 hover:text-ink">
                返回订单列表
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 text-xs leading-6 text-ink-2">
            <Badge tone="outline">车主权限</Badge>
            <p className="mt-3">
              你只能查看自己车辆的订单。支付、退款与结算结果由平台和运营处理，车主不能自行修改。
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
