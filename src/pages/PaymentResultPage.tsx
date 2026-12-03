import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function PaymentResultPage() {
  const { orderId } = useParams()
  const [params] = useSearchParams()
  const { state, getOrder, cancelOrder } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const order = orderId ? getOrder(orderId) : undefined
  const bike = order
    ? state.bikes.find((item) => item.id === order.bikeModelId)
    : undefined
  const failed = params.get('status') === 'failed'

  if (!order) {
    return (
      <Container className="py-20">
        <EmptyState
          title="订单不存在"
          description="请返回订单列表查看。"
          action={
            <ButtonLink to="/account/orders" variant="secondary" size="sm">
              我的订单
            </ButtonLink>
          }
        />
      </Container>
    )
  }

  const handleCancel = () => {
    const result = cancelOrder(order.id, '支付失败后取消')
    if (!result.ok) {
      toast({ title: '取消失败', description: result.message, tone: 'error' })
      return
    }
    toast({ title: '订单已取消', tone: 'info' })
    navigate(`/account/orders/${order.id}`, { replace: true })
  }

  return (
    <Container className="py-12 sm:py-20">
      <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <div className="flex flex-col items-center px-6 py-10 text-center sm:px-10">
          <span
            className={`flex size-16 items-center justify-center rounded-full ${
              failed ? 'bg-red-50 text-danger' : 'bg-brand-50 text-brand-700'
            }`}
          >
            {failed ? <XCircle size={30} /> : <CheckCircle2 size={30} />}
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-ink-3">
            {failed ? 'Payment failed' : 'Payment complete'}
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            {failed ? '支付未完成' : '支付成功'}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-7 text-ink-2">
            {failed
              ? '订单仍保留为待支付状态，你可以在支付截止前重新尝试，或取消订单。'
              : order.schemaVersion === 2
                ? '模拟支付已完成。订单已进入待取车状态，请与车主约定线下取车时间和地点。'
                : '模拟支付已完成。订单已进入待车主确认流程。'}
          </p>

          <div className="mt-7 w-full rounded-2xl bg-warm-50 p-5 text-left">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-ink-3">订单号</p>
                <p className="num mt-1 text-sm font-medium text-ink">{order.orderNo}</p>
              </div>
              <Badge tone={failed ? 'warning' : 'brand'}>
                {failed
                  ? '待支付'
                  : order.schemaVersion === 2
                    ? '待取车'
                    : '待确认'}
              </Badge>
            </div>
            <div className="mt-4 flex gap-3 border-t border-line pt-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-white p-1">
                <img
                  src={bike?.coverImage ?? '/images/bike-placeholder.svg'}
                  alt={bike?.name ?? '车型'}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{bike?.name}</p>
                <p className="mt-1 text-xs text-ink-3">
                  {formatDateRange(order.startDate, order.endDate)} · {order.rentalDays} 天
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-xs">
              <div>
                <p className="text-ink-3">应付合计</p>
                <p className="num mt-1 text-sm font-semibold text-ink">
                  {formatMoney(order.quote.totalChargeCents)}
                </p>
              </div>
              <div>
                <p className="text-ink-3">押金（可退）</p>
                <p className="num mt-1 text-sm font-semibold text-ink">
                  {formatMoney(order.quote.depositCents)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {failed && order.status === 'PENDING_PAYMENT' ? (
              <ButtonLink
                to={`/payment/${order.id}`}
                iconRight={<ArrowRight size={15} />}
              >
                重新支付
              </ButtonLink>
            ) : (
              <ButtonLink
                to={`/account/orders/${order.id}`}
                iconRight={<ArrowRight size={15} />}
              >
                查看订单
              </ButtonLink>
            )}
            {failed && order.status === 'PENDING_PAYMENT' ? (
              <Button variant="danger" onClick={handleCancel}>
                取消订单
              </Button>
            ) : (
              <ButtonLink to="/bikes" variant="secondary">
                继续选车
              </ButtonLink>
            )}
          </div>

          <Link to="/app" className="mt-6 text-xs text-ink-3 hover:text-brand-700">
            返回首页
          </Link>
        </div>
      </div>
    </Container>
  )
}
