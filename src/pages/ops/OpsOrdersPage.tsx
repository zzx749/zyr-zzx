import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Tabs } from '@/components/ui/Tabs'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { ORDER_STATUS_META, ORDER_STATUS_ORDER } from '@/domain/orderState'
import type { OrderStatus } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

type Tab = 'ALL' | OrderStatus

export function OpsOrdersPage() {
  const { state, currentUser } = useAppData()
  const [tab, setTab] = useState<Tab>('ALL')
  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const orders = state.orders
    .filter((order) => !campusId || order.campusId === campusId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const filtered = tab === 'ALL' ? orders : orders.filter((order) => order.status === tab)

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Order management"
        title="订单管理"
        description="查看本校订单状态、交接记录与异常情况。运营不能自行修改支付结果。"
        actions={<Badge tone="brand" icon={<ClipboardList size={12} />}>{orders.length} 笔订单</Badge>}
      />

      <Tabs
        items={[
          { value: 'ALL', label: '全部', count: orders.length },
          ...ORDER_STATUS_ORDER.map((status) => ({
            value: status,
            label: ORDER_STATUS_META[status].label,
            count: orders.filter((order) => order.status === status).length,
          })),
        ]}
        value={tab}
        onChange={(value) => setTab(value as Tab)}
      />

      {filtered.length === 0 ? (
        <EmptyState title="没有订单" description="当前筛选条件下没有本校订单。" />
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const bike = state.bikes.find((item) => item.id === order.bikeModelId)
            const tenant = state.users.find((item) => item.id === order.userId)
            const owner = state.users.find((item) => item.id === order.ownerId)
            return (
              <Link
                key={order.id}
                to={`/ops/orders/${order.id}`}
                className="block rounded-2xl border border-line bg-white p-5 transition hover:border-brand-200"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="num text-xs text-ink-3">{order.orderNo}</p>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink">
                      {bike?.name} · 租客 {tenant?.name} · 车主 {owner?.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-3">
                      {formatDateRange(order.startDate, order.endDate)} · {order.rentalDays} 天
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="num text-sm font-semibold text-ink">{formatMoney(order.quote.amountDueCents)}</p>
                    <p className="mt-1 text-xs text-ink-3">查看详情</p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
