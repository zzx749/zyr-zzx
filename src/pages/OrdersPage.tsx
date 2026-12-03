import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { OrderCard } from '@/components/order/OrderCard'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Tabs } from '@/components/ui/Tabs'
import { ORDER_STATUS_META, ORDER_STATUS_ORDER } from '@/domain/orderState'
import type { OrderStatus } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

type OrderTab = 'ALL' | OrderStatus

export function OrdersPage() {
  const { getUserOrders, refreshExpiredOrders } = useAppData()
  const [params, setParams] = useSearchParams()
  const current = (params.get('status') ?? 'ALL') as OrderTab
  const orders = getUserOrders()

  useEffect(() => {
    refreshExpiredOrders()
  }, [refreshExpiredOrders])

  const counts: Record<OrderTab, number> = {
    ALL: orders.length,
    PENDING_OWNER_ACCEPTANCE: 0,
    PENDING_PAYMENT: 0,
    PENDING_CONFIRMATION: 0,
    REJECTED: 0,
    PAYMENT_EXPIRED: 0,
    AWAITING_PICKUP: 0,
    IN_USE: 0,
    RETURN_REQUESTED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  }
  for (const order of orders) counts[order.status] += 1

  const filtered =
    current === 'ALL' ? orders : orders.filter((order) => order.status === current)

  const tabItems = [
    { value: 'ALL', label: '全部', count: counts.ALL },
    ...ORDER_STATUS_ORDER.map((status) => ({
      value: status,
      label: ORDER_STATUS_META[status].label,
      count: counts[status],
    })),
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            My orders
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">我的订单</h1>
          <p className="mt-1 text-xs text-ink-3">
            查看订单状态、支付、取还车与续租记录。
          </p>
        </div>
        <Badge tone="brand" icon={<ClipboardList size={12} />}>
          {orders.length} 笔订单
        </Badge>
      </div>

      <Tabs
        items={tabItems}
        value={current}
        onChange={(value) => {
          const next = new URLSearchParams(params)
          if (value === 'ALL') next.delete('status')
          else next.set('status', value)
          setParams(next, { replace: true })
        }}
      />

      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={current === 'ALL' ? '还没有订单' : '这个分类下没有订单'}
          description={
            current === 'ALL'
              ? '选一辆车，开始你的第一段城市骑行。'
              : '切换其他状态，或去车型列表看看。'
          }
          action={
            <Link
              to="/bikes"
              className="inline-flex rounded-control bg-brand-600 px-4 py-2 text-sm font-medium text-white"
            >
              去选车
            </Link>
          }
        />
      )}
    </div>
  )
}
