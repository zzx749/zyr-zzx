import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ClipboardList, RotateCcw, X } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { ORDER_STATUS_META } from '@/domain/orderState'
import type { OrderStatus } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

type OwnerTab = 'ALL' | OrderStatus

export function OwnerOrdersPage() {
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
  const [tab, setTab] = useState<OwnerTab>('ALL')
  if (!currentUser) return null

  const orders = state.orders
    .filter((order) => order.ownerId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const tabsOrder: OrderStatus[] = [
    'PENDING_CONFIRMATION',
    'PENDING_PAYMENT',
    'AWAITING_PICKUP',
    'IN_USE',
    'RETURN_REQUESTED',
    'COMPLETED',
    'CANCELLED',
  ]
  const filtered = tab === 'ALL' ? orders : orders.filter((order) => order.status === tab)

  const counts = tabsOrder.reduce<Record<string, number>>((acc, status) => {
    acc[status] = orders.filter((order) => order.status === status).length
    return acc
  }, {})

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
        eyebrow="Owner orders"
        title="租赁订单管理"
        description="确认租赁申请、交车、处理续租与还车。车主只能操作自己车辆的订单。"
        actions={<Badge tone="brand" icon={<ClipboardList size={12} />}>{orders.length} 笔订单</Badge>}
      />

      <Tabs
        items={[
          { value: 'ALL', label: '全部', count: orders.length },
          ...tabsOrder.map((status) => ({
            value: status,
            label: ORDER_STATUS_META[status].label,
            count: counts[status] ?? 0,
          })),
        ]}
        value={tab}
        onChange={(value) => setTab(value as OwnerTab)}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="没有订单"
          description="租客提交预约后，订单会出现在这里。"
          action={<Link to="/owner/vehicles" className="text-sm font-medium text-brand-700 hover:underline">管理车辆</Link>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const bike = state.bikes.find((item) => item.id === order.bikeModelId)
            const pendingExtension = order.extensionRequests.find((item) => item.status === 'PENDING')
            return (
              <article key={order.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex gap-4">
                    <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
                      <img src={bike?.coverImage ?? '/images/bike-placeholder.svg'} alt={bike?.name ?? '车辆'} className="h-full w-full object-contain" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="num text-xs text-ink-3">{order.orderNo}</p>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <p className="mt-1 text-sm font-semibold text-ink">{bike?.name} · {order.renter.name}</p>
                      <p className="mt-1 text-xs text-ink-3">
                        {formatDateRange(order.startDate, order.endDate)} · {order.rentalDays} 天
                      </p>
                      <p className="mt-1 text-xs text-ink-3">租客手机：{order.renter.phone}</p>
                      <p className="mt-1 text-sm font-medium text-brand-700">
                        {formatMoney(order.quote.amountDueCents)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {order.status === 'PENDING_CONFIRMATION' ? (
                      <>
                        <Button
                          size="sm"
                          onClick={() => run('已接受租赁申请', () => confirmOrder(order.id))}
                          iconLeft={<Check size={14} />}
                        >
                          接受申请
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => run('已拒绝租赁申请', () => ownerRejectOrder(order.id, '车主拒绝租赁申请'))}
                          iconLeft={<X size={14} />}
                        >
                          拒绝
                        </Button>
                      </>
                    ) : null}
                    {order.status === 'AWAITING_PICKUP' ? (
                      <Button
                        size="sm"
                        onClick={() => run('已确认交车', () => pickupOrder(order.id))}
                        iconLeft={<Check size={14} />}
                      >
                        确认交车
                      </Button>
                    ) : null}
                    {pendingExtension ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => run('已通过续租', () => approveExtension(order.id, pendingExtension.id))}
                        iconLeft={<RotateCcw size={14} />}
                      >
                        通过续租
                      </Button>
                    ) : null}
                    {order.status === 'RETURN_REQUESTED' ? (
                      <Button
                        size="sm"
                        onClick={() => run('已确认还车', () => confirmReturnByStore(order.id))}
                        iconLeft={<Check size={14} />}
                      >
                        确认还车
                      </Button>
                    ) : null}
                    <Link
                      to={`/owner/orders/${order.id}`}
                      className="inline-flex h-9 items-center rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:border-brand-200"
                    >
                      订单详情
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
