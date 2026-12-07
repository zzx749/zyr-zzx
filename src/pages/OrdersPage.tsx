import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { OrderCard } from '@/components/order/OrderCard'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Select } from '@/components/ui/Select'
import { ORDER_STATUS_META, ORDER_STATUS_ORDER } from '@/domain/orderState'
import type { OrderStatus } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'

type OrderTab = 'ALL' | OrderStatus

export function OrdersPage() {
  const { getUserOrders, refreshExpiredOrders } = useAppData()
  const [params, setParams] = useSearchParams()
  usePageMeta({
    title: '我的订单｜绿行 GreenRide',
    description: '查看预约、支付、取还车与续租记录。',
  })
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

  const options = [
    { value: 'ALL', label: `全部订单 · ${counts.ALL}` },
    ...ORDER_STATUS_ORDER.map((status) => ({
      value: status,
      label: `${ORDER_STATUS_META[status].label}${
        counts[status] > 0 ? ` · ${counts[status]}` : ''
      }`,
    })),
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand-700">订单记录</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">我的订单</h1>
          <p className="mt-1 text-sm text-ink-3">
            查看订单状态、支付、取还车与续租记录。
          </p>
        </div>
        <Badge tone="brand" icon={<ClipboardList size={12} />}>
          {orders.length} 笔订单
        </Badge>
      </div>

      <div className="flex flex-col gap-3 rounded-card border border-line bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <Select
          label="订单状态"
          value={current}
          onChange={(event) => {
            const value = event.target.value
            const next = new URLSearchParams(params)
            if (value === 'ALL') next.delete('status')
            else next.set('status', value)
            setParams(next, { replace: true })
          }}
          options={options}
          containerClassName="w-full sm:max-w-xs"
        />
        <p className="text-xs text-ink-3">
          共 {filtered.length} 笔
          {current === 'ALL' ? '' : `「${ORDER_STATUS_META[current].label}」订单`}
        </p>
      </div>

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
              ? '选一辆车，开始你的第一段校园出行。'
              : '切换其他状态，或去车型列表看看。'
          }
          action={
            <ButtonLink to="/bikes" size="sm">
              去选车
            </ButtonLink>
          }
        />
      )}
    </div>
  )
}
