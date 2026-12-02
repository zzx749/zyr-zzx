import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  RotateCcw,
  Store,
} from 'lucide-react'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import type { Order, PersistedStateV1 } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

export function DemoStorePage() {
  const {
    state,
    confirmOrder,
    pickupOrder,
    approveExtension,
    approveEarlyReturn,
    confirmReturnByStore,
    refreshExpiredOrders,
  } = useAppData()
  const { toast } = useToast()

  useEffect(() => {
    refreshExpiredOrders()
  }, [refreshExpiredOrders])

  const pendingActionOrders = state.orders.filter((order) => {
    const pendingExtension = order.extensionRequests.some(
      (request) => request.status === 'PENDING',
    )
    const pendingEarlyReturn = order.earlyReturnRequest?.status === 'PENDING'
    return (
      order.status === 'PENDING_CONFIRMATION' ||
      order.status === 'AWAITING_PICKUP' ||
      order.status === 'IN_USE' ||
      pendingExtension ||
      pendingEarlyReturn
    )
  })

  const runAction = (label: string, action: () => { ok: boolean; message?: string }) => {
    const result = action()
    toast({
      title: result.ok ? label : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <Container className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Demo store
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            演示门店操作台
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-2">
            这是本地模拟门店入口，用于推进订单状态。操作会直接影响 localStorage 中的订单、库存与优惠券。
          </p>
        </div>
        <Badge tone="warning" icon={<Store size={12} />}>
          仅前端模拟
        </Badge>
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">待门店处理</h2>
            <p className="mt-1 text-xs text-ink-3">
              确认订单、确认取车、审核续租与提前还车。
            </p>
          </div>
          <Badge tone="brand">{pendingActionOrders.length} 笔</Badge>
        </div>

        {pendingActionOrders.length > 0 ? (
          <div className="mt-4 space-y-3">
            {pendingActionOrders.map((order) => (
              <DemoOrderRow
                key={order.id}
                order={order}
                state={state}
                onConfirm={() =>
                  runAction('订单已确认，进入待取车', () => confirmOrder(order.id))
                }
                onPickup={() =>
                  runAction('已确认取车，订单进入租赁中', () => pickupOrder(order.id))
                }
                onApproveExtension={(requestId) =>
                  runAction('续租已通过，租期与费用已更新', () =>
                    approveExtension(order.id, requestId),
                  )
                }
                onApproveEarlyReturn={() =>
                  runAction('提前还车已确认，订单已完成', () =>
                    approveEarlyReturn(order.id),
                  )
                }
                onConfirmReturn={() =>
                  runAction('还车已确认，订单已完成', () =>
                    confirmReturnByStore(order.id),
                  )
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-4"
            title="暂时没有待处理订单"
            description="用户创建并支付订单后，会出现在这里等待门店确认。"
          />
        )}
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">全部订单</h2>
            <p className="mt-1 text-xs text-ink-3">共 {state.orders.length} 笔本地订单。</p>
          </div>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
          >
            用户订单页
            <ArrowRight size={13} />
          </Link>
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-white">
          {state.orders.length > 0 ? (
            state.orders.map((order) => {
              const bike = state.bikes.find((item) => item.id === order.bikeModelId)
              const user = state.users.find((item) => item.id === order.userId)
              return (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 border-b border-line px-4 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="num text-xs font-medium text-ink">{order.orderNo}</p>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-sm text-ink">
                      {bike?.name} · {user?.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-3">
                      {formatDateRange(order.startDate, order.endDate)} ·{' '}
                      {formatMoney(order.quote.totalChargeCents)}
                    </p>
                  </div>
                  <Link
                    to={`/account/orders/${order.id}`}
                    className="text-xs font-medium text-brand-700 hover:underline"
                  >
                    查看详情
                  </Link>
                </div>
              )
            })
          ) : (
            <div className="px-4 py-10 text-center text-sm text-ink-3">
              还没有订单，先从车型列表创建一笔预约。
            </div>
          )}
        </div>
      </section>
    </Container>
  )
}

function DemoOrderRow({
  order,
  state,
  onConfirm,
  onPickup,
  onApproveExtension,
  onApproveEarlyReturn,
  onConfirmReturn,
}: {
  order: Order
  state: PersistedStateV1
  onConfirm: () => void
  onPickup: () => void
  onApproveExtension: (requestId: string) => void
  onApproveEarlyReturn: () => void
  onConfirmReturn: () => void
}) {
  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  const user = state.users.find((item) => item.id === order.userId)
  const pendingExtension = order.extensionRequests.find(
    (request) => request.status === 'PENDING',
  )
  const pendingEarlyReturn = order.earlyReturnRequest?.status === 'PENDING'

  return (
    <article className="rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
            <img
              src={bike?.coverImage ?? '/images/bike-placeholder.svg'}
              alt={bike?.name ?? '车型'}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="num text-xs font-medium text-ink">{order.orderNo}</p>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm font-semibold text-ink">
              {bike?.name} · {user?.name}
            </p>
            <p className="mt-1 text-xs text-ink-3">
              {formatDateRange(order.startDate, order.endDate)} · {formatMoney(order.quote.totalChargeCents)}
            </p>
            <p className="mt-1 text-xs text-ink-3">
              {state.stores.find((store) => store.id === order.pickupStoreId)?.name} →{' '}
              {state.stores.find((store) => store.id === order.returnStoreId)?.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 sm:justify-end">
          {order.status === 'PENDING_CONFIRMATION' ? (
            <Button size="sm" onClick={onConfirm} iconLeft={<CheckCircle2 size={14} />}>
              确认订单
            </Button>
          ) : null}
          {order.status === 'AWAITING_PICKUP' ? (
            <Button size="sm" onClick={onPickup} iconLeft={<Clock3 size={14} />}>
              确认取车
            </Button>
          ) : null}
          {pendingExtension ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onApproveExtension(pendingExtension.id)}
              iconLeft={<RotateCcw size={14} />}
            >
              通过续租
            </Button>
          ) : null}
          {pendingEarlyReturn ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={onApproveEarlyReturn}
              iconLeft={<CheckCircle2 size={14} />}
            >
              确认还车
            </Button>
          ) : order.status === 'IN_USE' ? (
            <Button
              size="sm"
              onClick={onConfirmReturn}
              iconLeft={<CheckCircle2 size={14} />}
            >
              确认还车
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
