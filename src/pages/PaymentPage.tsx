import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowRight,
  Clock3,
  CreditCard,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { PriceBreakdown } from '@/components/booking/PriceBreakdown'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import {
  formatDateRange,
  formatDateTime,
  getRemainingMinutes,
} from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import {
  formatShanghaiDateTime,
  isPaymentDeadlineReached,
} from '@/domain/rentalTime'
import { useAppData } from '@/features/appData/AppDataContext'

export function PaymentPage() {
  const { orderId } = useParams()
  const {
    state,
    getOrder,
    payOrder,
    cancelOrder,
    refreshExpiredOrders,
  } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [paying, setPaying] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [clock, setClock] = useState(() => Date.now())
  const order = orderId ? getOrder(orderId) : undefined
  const bike = order
    ? state.bikes.find((item) => item.id === order.bikeModelId)
    : undefined
  const owner = order
    ? state.users.find((item) => item.id === order.ownerId)
    : undefined

  useEffect(() => {
    refreshExpiredOrders()
    const timer = window.setInterval(() => {
      setClock(Date.now())
      refreshExpiredOrders()
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [refreshExpiredOrders])

  if (!order) {
    return (
      <Container className="py-20">
        <EmptyState
          title="订单不存在"
          description="订单可能已被删除，或你没有访问权限。"
          action={
            <ButtonLink to="/account/orders" variant="secondary" size="sm">
              返回我的订单
            </ButtonLink>
          }
        />
      </Container>
    )
  }

  const isNewFlow = order.schemaVersion === 2
  const deadlineAt = isNewFlow ? order.paymentDeadline : order.expiresAt
  const deadlineReached = Boolean(
    deadlineAt && isPaymentDeadlineReached(deadlineAt, new Date(clock)),
  )
  const canPay = isNewFlow
    ? order.status === 'PENDING_PAYMENT' &&
      Boolean(order.acceptedAt) &&
      Boolean(deadlineAt) &&
      !deadlineReached &&
      order.payment.status === 'UNPAID'
    : order.status === 'PENDING_PAYMENT'

  if (!canPay) {
    const isPaid =
      order.payment.status === 'PAID' ||
      order.status === 'AWAITING_PICKUP' ||
      order.status === 'IN_USE' ||
      order.status === 'RETURN_REQUESTED' ||
      order.status === 'COMPLETED'
    const canRebook =
      isNewFlow &&
      (order.status === 'REJECTED' ||
        order.status === 'PAYMENT_EXPIRED' ||
        order.status === 'CANCELLED' ||
        deadlineReached)

    const title = isNewFlow
      ? order.status === 'PENDING_OWNER_ACCEPTANCE'
        ? '等待车主接受预约'
        : order.status === 'REJECTED'
          ? '车主已拒绝预约'
          : order.status === 'PAYMENT_EXPIRED' || deadlineReached
            ? '支付已超时'
            : isPaid
              ? '订单已支付'
              : order.status === 'CANCELLED'
                ? '订单已取消'
                : '订单尚未进入支付阶段'
      : order.status === 'CANCELLED'
        ? '订单已取消'
        : '订单无需支付'

    const description = isNewFlow
      ? order.status === 'PENDING_OWNER_ACCEPTANCE'
        ? '车主接受预约后，你才可以在 15 分钟内完成支付。'
        : order.status === 'REJECTED'
          ? '该预约时间段已释放，可以重新选择其他车辆或时间。'
          : order.status === 'PAYMENT_EXPIRED' || deadlineReached
            ? '支付截止时间已过，预约时间段已释放，请重新预约。'
            : isPaid
              ? '该订单已完成支付，可以查看订单详情。'
              : order.status === 'CANCELLED'
                ? '该订单已取消，预约时间段已释放。'
                : '该订单当前不可支付。'
      : order.status === 'CANCELLED'
        ? '该订单已取消或支付超时，预约时段已释放。'
        : '该订单已完成支付，可以查看订单详情。'

    return (
      <Container className="py-20">
        <EmptyState
          title={title}
          description={description}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink to={`/account/orders/${order.id}`} size="sm">
                查看订单
              </ButtonLink>
              {canRebook ? (
                <ButtonLink
                  to={`/bikes/${order.bikeModelId}`}
                  variant="secondary"
                  size="sm"
                >
                  重新预约
                </ButtonLink>
              ) : null}
            </div>
          }
        />
      </Container>
    )
  }

  const remaining = deadlineAt
    ? getRemainingMinutes(deadlineAt, new Date(clock))
    : isNewFlow
      ? 0
      : 15
  const scheduleLabel =
    order.startAt && order.endAt
      ? `${formatShanghaiDateTime(order.startAt)} — ${formatShanghaiDateTime(order.endAt)}`
      : `${formatDateRange(order.startDate, order.endDate)} · ${order.rentalDays} 天`

  const handlePay = () => {
    setPaying(true)
    const result = payOrder(order.id)
    setPaying(false)
    if (!result.ok) {
      toast({
        title: '支付失败',
        description: result.message,
        tone: 'error',
      })
      return
    }
    navigate(`/payment/result/${order.id}?status=success`, { replace: true })
  }

  const handleFailure = () => {
    navigate(`/payment/result/${order.id}?status=failed`)
  }

  const handleCancel = () => {
    const result = cancelOrder(order.id, '支付前取消订单')
    setCancelOpen(false)
    if (!result.ok) {
      toast({ title: '取消失败', description: result.message, tone: 'error' })
      return
    }
    toast({ title: '订单已取消', tone: 'info' })
    navigate(`/account/orders/${order.id}`, { replace: true })
  }

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Payment
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-3xl">
            模拟支付
          </h1>
        </div>
        <Badge tone="warning" icon={<Clock3 size={12} />}>
          剩余 {remaining} 分钟
        </Badge>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-5">
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-ink-3">订单号</p>
                <p className="num mt-1 text-sm font-medium text-ink">{order.orderNo}</p>
              </div>
              <Badge tone="warning">待支付</Badge>
            </div>

            <div className="mt-5 flex gap-4 rounded-xl bg-warm-50 p-4">
              <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
                <img
                  src={bike?.coverImage ?? '/images/bike-placeholder.svg'}
                  alt={bike?.name ?? '车型'}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{bike?.name}</p>
                <p className="mt-1 text-xs text-ink-3">{scheduleLabel}</p>
                <p className="mt-1 text-xs text-ink-3">
                  车主：{owner?.name ?? '个人车主'} · 线下自行交接
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 text-xs text-ink-2 sm:grid-cols-2">
              <p>
                租赁开始：
                {order.startAt
                  ? formatShanghaiDateTime(order.startAt)
                  : order.startDate}
              </p>
              <p>
                租赁结束：
                {order.endAt
                  ? formatShanghaiDateTime(order.endAt)
                  : order.endDate}
              </p>
              <p>租车人：{order.renter.name} · {order.renter.phone}</p>
              <p>下单时间：{formatDateTime(order.createdAt)}</p>
              {isNewFlow && deadlineAt ? (
                <p className="sm:col-span-2 text-warning">
                  支付截止：{formatShanghaiDateTime(deadlineAt)}
                </p>
              ) : null}
            </div>
            <p className="mt-3 rounded-lg bg-warm-50 px-3 py-2 text-xs leading-5 text-ink-3">
              支付后请通过订单与车主沟通，自行约定线下取车和还车的地点与时间，并在交接时留存照片。
            </p>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CreditCard size={17} className="text-brand-600" />
              <h2 className="text-sm font-semibold text-ink">支付方式</h2>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-4">
              <div>
                <p className="text-sm font-medium text-ink">模拟支付（演示环境）</p>
                <p className="mt-1 text-xs text-ink-3">
                  不接入微信、支付宝或银行卡，不会产生真实扣款。
                </p>
              </div>
              <ShieldCheck size={20} className="shrink-0 text-brand-600" />
            </div>
            <p className="mt-4 text-xs leading-6 text-ink-3">
              这是前端演示支付。支付成功会改变订单状态并写入时间线；支付失败不会改变订单，可以重新尝试。
            </p>
          </section>

          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              loading={paying}
              onClick={handlePay}
              iconRight={<ArrowRight size={17} />}
            >
              确认支付 {formatMoney(order.quote.totalChargeCents)}
            </Button>
            <Button variant="secondary" size="lg" onClick={handleFailure}>
              模拟支付失败
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setCancelOpen(true)}>
              取消订单
            </Button>
          </div>
        </div>

        <aside className="surface-card p-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">费用明细</h2>
            <Badge tone="outline">{order.rentalDays} 天</Badge>
          </div>
          <div className="mt-4">
            <PriceBreakdown quote={order.quote} />
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-warm-50 px-4 py-3">
            <div>
              <p className="text-xs text-ink-3">押金状态</p>
              <p className="mt-0.5 text-sm font-medium text-ink">待支付</p>
            </div>
            <p className="num text-sm text-ink">
              {formatMoney(order.quote.depositCents)}
            </p>
          </div>
          <Link
            to={`/account/orders/${order.id}`}
            className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
          >
            查看订单详情
            <ArrowRight size={13} />
          </Link>
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="取消待支付订单？"
        description="订单取消后会立即释放预约时段，且无法恢复。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              继续支付
            </Button>
            <Button variant="danger" onClick={handleCancel} iconLeft={<XCircle size={15} />}>
              确认取消
            </Button>
          </>
        }
      >
        <p className="text-sm leading-7 text-ink-2">
          当前订单尚未支付，取消不会产生退款。你可以稍后重新预约。
        </p>
      </Modal>
    </Container>
  )
}
