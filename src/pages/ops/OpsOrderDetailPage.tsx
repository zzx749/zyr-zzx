import { Link, useParams } from 'react-router-dom'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { HandoverPlanCard } from '@/components/order/HandoverPlanCard'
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
  const campus = state.campuses.find((item) => item.id === order.campusId)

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
              <div><dt className="text-ink-3">校园</dt><dd className="mt-1 text-ink">{campus?.name ?? '—'}</dd></div>
              <div><dt className="text-ink-3">交接方式</dt><dd className="mt-1 text-ink">双方线下自行约定</dd></div>
              <div><dt className="text-ink-3">创建时间</dt><dd className="mt-1 text-ink">{formatDateTime(order.createdAt)}</dd></div>
              <div><dt className="text-ink-3">支付 / 押金</dt><dd className="mt-1 text-ink">{order.payment.status} / {order.depositStatus}</dd></div>
              {order.status === 'COMPLETED' ? (
                <>
                  <div>
                    <dt className="text-ink-3">平台佣金</dt>
                    <dd className="num mt-1 text-ink">
                      {order.commissionCents != null
                        ? `¥${(order.commissionCents / 100).toFixed(2)}`
                        : '历史订单未冻结'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-3">车主应收</dt>
                    <dd className="num mt-1 text-ink">
                      {order.ownerReceivableCents != null
                        ? `¥${(order.ownerReceivableCents / 100).toFixed(2)}`
                        : '—'}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">费用明细</h2>
            <div className="mt-4"><PriceBreakdown quote={order.quote} /></div>
          </section>

          <HandoverPlanCard order={order} />

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">交接凭证</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {(['pickup', 'return'] as const).map((key) => {
                const record = order.handover?.[key]
                return (
                  <div key={key} className="rounded-xl border border-line p-4">
                    <p className="text-xs font-medium text-ink">
                      {key === 'pickup' ? '取车交接' : '还车交接'}
                    </p>
                    {record ? (
                      <>
                        <p className="mt-1 text-[11px] text-ink-3">
                          {formatDateTime(record.confirmedAt)} ·{' '}
                          {record.confirmedBy === 'OWNER' ? '车主确认' : '租客确认'}
                        </p>
                        {record.note ? (
                          <p className="mt-2 text-xs leading-5 text-ink-2">{record.note}</p>
                        ) : null}
                        {record.photos.length > 0 ? (
                          <div className="mt-2 grid grid-cols-3 gap-2">
                            {record.photos.map((photo, index) => (
                              <a
                                key={`${key}-${index}`}
                                href={photo}
                                target="_blank"
                                rel="noreferrer"
                                className="aspect-square overflow-hidden rounded-lg border border-line"
                              >
                                <img
                                  src={photo}
                                  alt={`${key} ${index + 1}`}
                                  className="h-full w-full object-cover"
                                />
                              </a>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-[11px] text-ink-3">未上传照片</p>
                        )}
                      </>
                    ) : (
                      <p className="mt-2 text-[11px] text-ink-3">尚未确认</p>
                    )}
                  </div>
                )
              })}
            </div>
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
