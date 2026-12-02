import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Copy,
  MapPin,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { OrderTimeline } from '@/components/order/OrderTimeline'
import { PriceBreakdown } from '@/components/booking/PriceBreakdown'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import {
  addDaysToDateString,
  formatDateRange,
  formatDateTime,
  getMaxEndDate,
} from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import type { OrderPayment, Order } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

const paymentLabels: Record<OrderPayment['status'], string> = {
  UNPAID: '未支付',
  PAID: '已支付',
  REFUNDED: '已退款',
}

const depositLabels: Record<Order['depositStatus'], string> = {
  PENDING: '待支付',
  PAID: '已支付（可退）',
  REFUNDED: '已退还',
}

const cancelReasons = [
  '行程调整',
  '找到替代车辆',
  '价格原因',
  '重复下单',
  '其他',
]

export function OrderDetailPage() {
  const { orderId } = useParams()
  const {
    state,
    getOrder,
    cancelOrder,
    pickupOrder,
    requestExtension,
    requestEarlyReturn,
    submitComplaint,
    submitRefund,
    refreshExpiredOrders,
  } = useAppData()
  const { toast } = useToast()
  const order = orderId ? getOrder(orderId) : undefined

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState(cancelReasons[0])
  const [extensionOpen, setExtensionOpen] = useState(false)
  const [newEndDate, setNewEndDate] = useState('')
  const [earlyReturnOpen, setEarlyReturnOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [serviceOpen, setServiceOpen] = useState<'complaint' | 'refund' | null>(null)
  const [serviceText, setServiceText] = useState('')

  useEffect(() => {
    refreshExpiredOrders()
  }, [refreshExpiredOrders])

  if (!order) {
    return (
      <EmptyState
        title="订单不存在"
        description="订单可能已被删除，或你没有访问权限。"
        action={
          <ButtonLink to="/account/orders" variant="secondary" size="sm">
            返回我的订单
          </ButtonLink>
        }
      />
    )
  }

  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  const pickupStore = state.stores.find((item) => item.id === order.pickupStoreId)
  const returnStore = state.stores.find((item) => item.id === order.returnStoreId)
  const pendingExtension = order.extensionRequests.find(
    (request) => request.status === 'PENDING',
  )
  const earlyReturn = order.earlyReturnRequest
  const isActive = order.status === 'IN_USE'

  const handleCancel = () => {
    const result = cancelOrder(order.id, cancelReason)
    setCancelOpen(false)
    toast({
      title: result.ok ? '订单已取消' : '取消失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const openExtension = () => {
    setNewEndDate(addDaysToDateString(order.endDate, 3))
    setExtensionOpen(true)
  }

  const handleExtension = () => {
    const result = requestExtension(order.id, newEndDate)
    setExtensionOpen(false)
    toast({
      title: result.ok ? '续租申请已提交' : '续租失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handleEarlyReturn = () => {
    const result = requestEarlyReturn(order.id)
    setEarlyReturnOpen(false)
    toast({
      title: result.ok ? '提前还车申请已提交' : '申请失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handleReturn = () => {
    const result = requestEarlyReturn(order.id)
    setReturnOpen(false)
    toast({
      title: result.ok ? '还车申请已提交' : '还车失败',
      description: result.ok ? '等待车主确认交接后订单完成。' : result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handleService = () => {
    if (!serviceText.trim()) {
      toast({ title: '请填写说明', tone: 'error' })
      return
    }
    const result =
      serviceOpen === 'refund'
        ? submitRefund({ orderId: order.id, reason: serviceText.trim() })
        : submitComplaint({ orderId: order.id, subject: '订单服务反馈', description: serviceText.trim() })
    setServiceOpen(null)
    setServiceText('')
    toast({
      title: result.ok ? '申请已提交' : '提交失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const copyOrderNo = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNo)
      toast({ title: '订单号已复制', tone: 'success' })
    } catch {
      toast({ title: '复制失败，请手动选择', tone: 'error' })
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={order.status} />
              <span className="text-xs text-ink-3">
                创建于 {formatDateTime(order.createdAt)}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <p className="num text-sm font-medium text-ink">{order.orderNo}</p>
              <button
                type="button"
                onClick={() => void copyOrderNo()}
                className="rounded p-1 text-ink-3 transition hover:bg-warm-100 hover:text-ink"
                aria-label="复制订单号"
              >
                <Copy size={14} />
              </button>
            </div>
          </div>
          <Link
            to="/account/orders"
            className="text-xs font-medium text-brand-700 hover:underline"
          >
            返回订单列表
          </Link>
        </div>

        <div className="mt-5 flex gap-4 rounded-xl bg-warm-50 p-4">
          <div className="flex size-24 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
            <img
              src={bike?.coverImage ?? '/images/bike-placeholder.svg'}
              alt={bike?.name ?? '车型'}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-lg font-semibold text-ink">
                  {bike?.name ?? '车型信息'}
                </h1>
                <p className="mt-1 text-sm text-ink-2">
                  {formatDateRange(order.startDate, order.endDate)} · {order.rentalDays} 天
                </p>
              </div>
              <p className="num text-lg font-semibold text-ink">
                {formatMoney(order.quote.totalChargeCents)}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <Badge tone="neutral">{pickupStore?.name} 取车</Badge>
              <Badge tone="neutral">{returnStore?.name} 还车</Badge>
              {order.pickupStoreId !== order.returnStoreId ? (
                <Badge tone="warning">异地还车 ¥20</Badge>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-5">
          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold text-ink">租赁信息</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-ink-3">取车门店</dt>
                <dd className="mt-1 text-ink">
                  {pickupStore?.name}
                  <span className="mt-1 block text-xs text-ink-3">
                    {pickupStore?.address} · {pickupStore?.hours}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">还车门店</dt>
                <dd className="mt-1 text-ink">
                  {returnStore?.name}
                  <span className="mt-1 block text-xs text-ink-3">
                    {returnStore?.address} · {returnStore?.hours}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">租车人</dt>
                <dd className="mt-1 text-ink">
                  {order.renter.name}
                  <span className="mt-1 block text-xs text-ink-3">
                    {order.renter.phone}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">支付 / 押金</dt>
                <dd className="mt-1 text-ink">
                  {paymentLabels[order.payment.status]} /{' '}
                  {depositLabels[order.depositStatus]}
                  <span className="mt-1 block text-xs text-ink-3">
                    实付 {formatMoney(order.payment.amountPaidCents)}
                  </span>
                </dd>
              </div>
            </dl>
            {order.renter.note ? (
              <p className="mt-4 rounded-lg bg-warm-50 px-3 py-2 text-xs text-ink-2">
                备注：{order.renter.note}
              </p>
            ) : null}
          </section>

          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold text-ink">费用明细</h2>
            <div className="mt-4">
              <PriceBreakdown quote={order.quote} />
            </div>
          </section>

          {pendingExtension ? (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-warning">续租申请待审核</h2>
                <Badge tone="warning">待审核</Badge>
              </div>
              <div className="mt-3 grid gap-2 text-xs text-ink-2 sm:grid-cols-3">
                <p>原结束日：{pendingExtension.oldEndDate}</p>
                <p>新结束日：{pendingExtension.newEndDate}</p>
                <p>
                  调整金额：{formatMoney(pendingExtension.adjustmentCents)}
                </p>
              </div>
              <Link
                to="/owner/orders"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
              >
                前往车主中心审核
                <ArrowRight size={13} />
              </Link>
            </section>
          ) : null}

          {earlyReturn ? (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-warning">提前还车申请</h2>
                <Badge tone={earlyReturn.status === 'PENDING' ? 'warning' : 'success'}>
                  {earlyReturn.status === 'PENDING' ? '待审核' : '已处理'}
                </Badge>
              </div>
              <p className="mt-3 text-xs leading-6 text-ink-2">
                {earlyReturn.settlementNote}
              </p>
              {earlyReturn.status === 'PENDING' ? (
                <Link
                  to="/owner/orders"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                >
                  前往车主中心确认还车
                  <ArrowRight size={13} />
                </Link>
              ) : null}
            </section>
          ) : null}

          {order.status === 'COMPLETED' && order.returnInfo ? (
            <section className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
              <h2 className="text-sm font-semibold text-brand-900">还车完成</h2>
              <p className="mt-2 text-xs leading-6 text-brand-900/70">
                还车时间：{formatDateTime(order.returnInfo.returnedAt)} · 还车门店：
                {state.stores.find((store) => store.id === order.returnInfo?.storeId)?.name}
              </p>
              <p className="mt-1 text-xs leading-6 text-brand-900/70">
                押金已模拟退还。{order.returnInfo.isEarly ? '本单为提前还车。' : ''}
              </p>
            </section>
          ) : null}

          {order.cancellation ? (
            <section className="rounded-2xl border border-red-100 bg-red-50/50 p-5">
              <h2 className="text-sm font-semibold text-danger">取消记录</h2>
              <p className="mt-2 text-xs leading-6 text-ink-2">
                取消时间：{formatDateTime(order.cancellation.cancelledAt)}
                <br />
                取消原因：{order.cancellation.reason}
                <br />
                模拟退款：{formatMoney(order.cancellation.refundedCents)}
              </p>
            </section>
          ) : null}

          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold text-ink">订单时间线</h2>
            <div className="mt-4">
              <OrderTimeline events={order.events} />
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold text-ink">订单操作</h2>
            <p className="mt-1 text-xs leading-6 text-ink-3">
              {order.status === 'PENDING_PAYMENT'
                ? '请在 15 分钟内完成模拟支付，超时订单会自动取消。'
                : order.status === 'PENDING_CONFIRMATION'
                  ? '支付已完成，等待车主确认。你可以在车主中心处理该订单。'
                  : order.status === 'AWAITING_PICKUP'
                    ? '门店已确认，请按预约时间到店取车。'
                    : order.status === 'IN_USE'
                      ? '租赁中，可申请续租、提前还车或正常还车。'
                      : order.status === 'COMPLETED'
                        ? '订单已完成，可以再次租赁同款车型。'
                        : '订单已取消，可以重新选车。'}
            </p>

            <div className="mt-4 space-y-2">
              {order.status === 'PENDING_PAYMENT' ? (
                <>
                  <ButtonLink
                    to={`/payment/${order.id}`}
                    fullWidth
                    iconRight={<ArrowRight size={15} />}
                  >
                    继续支付
                  </ButtonLink>
                  <Button
                    variant="danger"
                    fullWidth
                    onClick={() => setCancelOpen(true)}
                  >
                    取消订单
                  </Button>
                </>
              ) : null}

              {order.status === 'PENDING_CONFIRMATION' ? (
                <>
                  <div className="rounded-xl bg-brand-50 px-3 py-3 text-xs leading-6 text-brand-900/75">
                    支付已完成，等待车主确认。车主确认后订单会进入待取车状态。
                  </div>
                  <Button
                    variant="danger"
                    fullWidth
                    onClick={() => setCancelOpen(true)}
                  >
                    取消订单
                  </Button>
                </>
              ) : null}

              {order.status === 'AWAITING_PICKUP' ? (
                <>
                  <div className="rounded-xl bg-brand-50 px-3 py-3 text-xs leading-6 text-brand-900/75">
                    <p className="flex items-center gap-1.5 font-medium text-brand-900">
                      <MapPin size={13} />
                      {pickupStore?.name}
                    </p>
                    <p className="mt-1">{pickupStore?.address}</p>
                    <p>{pickupStore?.hours}</p>
                  </div>
                  <Button
                    fullWidth
                    onClick={() => {
                      const result = pickupOrder(order.id)
                      toast({
                        title: result.ok ? '已确认取车' : '取车失败',
                        description: result.message,
                        tone: result.ok ? 'success' : 'error',
                      })
                    }}
                  >
                    确认取车
                  </Button>
                  <Button
                    variant="danger"
                    fullWidth
                    onClick={() => setCancelOpen(true)}
                  >
                    取消订单
                  </Button>
                </>
              ) : null}

              {order.status === 'RETURN_REQUESTED' ? (
                <div className="rounded-xl bg-amber-50 px-3 py-3 text-xs leading-6 text-warning">
                  还车申请已提交，等待车主确认交接。确认后押金将模拟退还。
                </div>
              ) : null}

              {isActive ? (
                <>
                  {pendingExtension ? (
                    <div className="rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-warning">
                      续租申请待审核，门店处理后可更新租期。
                    </div>
                  ) : (
                    <Button variant="secondary" fullWidth onClick={openExtension}>
                      申请续租
                    </Button>
                  )}
                  {earlyReturn?.status === 'PENDING' ? (
                    <div className="rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-warning">
                      提前还车申请待门店确认。
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={() => setEarlyReturnOpen(true)}
                    >
                      申请提前还车
                    </Button>
                  )}
                  <Button fullWidth onClick={() => setReturnOpen(true)}>
                    提交还车申请
                  </Button>
                </>
              ) : null}

              {order.status === 'COMPLETED' || order.status === 'CANCELLED' ? (
                <ButtonLink
                  to={`/bikes/${order.bikeModelId}`}
                  variant="secondary"
                  fullWidth
                  iconRight={<RotateCcw size={14} />}
                >
                  再次租赁同款
                </ButtonLink>
              ) : null}
            </div>
          </section>

          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold text-ink">租赁服务</h2>
            <p className="mt-1 text-xs leading-6 text-ink-3">
              故障报修、退款申请或服务投诉会提交到运营端处理。
            </p>
            <div className="mt-3 space-y-2">
              <Button variant="secondary" fullWidth onClick={() => setServiceOpen('complaint')}>
                故障报修 / 投诉
              </Button>
              {order.payment.status === 'PAID' ? (
                <Button variant="secondary" fullWidth onClick={() => setServiceOpen('refund')}>
                  申请退款
                </Button>
              ) : null}
            </div>
          </section>

          <section className="surface-card p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-brand-600" />
              <h2 className="text-sm font-semibold text-ink">支付与押金</h2>
            </div>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-3">支付状态</dt>
                <dd className="font-medium text-ink">
                  {paymentLabels[order.payment.status]}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-3">实付金额</dt>
                <dd className="num text-ink">
                  {formatMoney(order.payment.amountPaidCents)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-3">已退款</dt>
                <dd className="num text-ink">
                  {formatMoney(order.payment.refundedCents)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-3">押金状态</dt>
                <dd className="font-medium text-ink">
                  {depositLabels[order.depositStatus]}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-[11px] leading-5 text-ink-3">
              演示环境不涉及真实资金。押金在还车或取消后模拟退还。
            </p>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <Link
              to="/owner/orders"
              className="flex items-center justify-between gap-3 text-sm font-medium text-ink hover:text-brand-700"
            >
              车主中心订单
              <ArrowRight size={15} />
            </Link>
            <p className="mt-2 text-xs leading-6 text-ink-3">
              本地模拟门店确认、取车、续租审核和提前还车审核。
            </p>
          </section>
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="取消订单"
        description={
          order.status === 'PENDING_PAYMENT'
            ? '当前订单未支付，取消不会产生退款。'
            : '已支付订单取消后将模拟全额退款，并释放库存。'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              暂不取消
            </Button>
            <Button variant="danger" onClick={handleCancel} iconLeft={<XCircle size={15} />}>
              确认取消
            </Button>
          </>
        }
      >
        <Select
          label="取消原因"
          value={cancelReason}
          onChange={(event) => setCancelReason(event.target.value)}
          options={cancelReasons.map((reason) => ({
            value: reason,
            label: reason,
          }))}
        />
      </Modal>

      <Modal
        open={extensionOpen}
        onClose={() => setExtensionOpen(false)}
        title="申请续租"
        description="续租会检查该车辆在延长日期内是否可租，提交后需车主审核。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setExtensionOpen(false)}>
              取消
            </Button>
            <Button onClick={handleExtension} iconRight={<CalendarDays size={15} />}>
              提交续租申请
            </Button>
          </>
        }
      >
        <Input
          label="新的结束日期"
          type="date"
          min={addDaysToDateString(order.endDate, 1)}
          max={getMaxEndDate(order.startDate)}
          value={newEndDate}
          onChange={(event) => setNewEndDate(event.target.value)}
          hint="续租后总租期不能超过 90 天，需补交租金差额。"
        />
      </Modal>

      <Modal
        open={earlyReturnOpen}
        onClose={() => setEarlyReturnOpen(false)}
        title="申请提前还车"
        description="提交后需车主确认，确认完成后订单结束。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEarlyReturnOpen(false)}>
              返回
            </Button>
            <Button onClick={handleEarlyReturn}>提交申请</Button>
          </>
        }
      >
        <div className="rounded-xl bg-warm-50 p-4 text-sm leading-7 text-ink-2">
          预计还车时间：现在
          <br />
          结算说明：押金退还，未使用租金不退，无违约金（演示规则）。
          <br />
          车辆归还后，订单进入已完成状态。
        </div>
      </Modal>

      <Modal
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        title="提交还车申请"
        description="提交后需要车主确认交接，确认完成后订单结束并模拟退还押金。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReturnOpen(false)}>
              取消
            </Button>
            <Button onClick={handleReturn}>提交申请</Button>
          </>
        }
      >
        <div className="rounded-xl bg-warm-50 p-4 text-sm leading-7 text-ink-2">
          还车门店：{returnStore?.name}
          <br />
          还车后押金模拟退还，订单进入已完成状态。
          {order.endDate && new Date() < new Date(`${order.endDate}T00:00:00`) ? (
            <span className="mt-2 block text-warning">
              当前尚未到计划结束日期，正常还车也会按提前还车记录。
            </span>
          ) : null}
        </div>
      </Modal>

      <Modal
        open={Boolean(serviceOpen)}
        onClose={() => setServiceOpen(null)}
        title={serviceOpen === 'refund' ? '申请退款' : '故障报修 / 投诉'}
        description="演示环境会将申请记录到运营端，由运营人员处理。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setServiceOpen(null)}>取消</Button>
            <Button onClick={handleService}>提交</Button>
          </>
        }
      >
        <label htmlFor="service-text" className="text-sm font-medium text-ink">
          {serviceOpen === 'refund' ? '退款原因' : '问题描述'}
        </label>
        <textarea
          id="service-text"
          rows={4}
          value={serviceText}
          onChange={(event) => setServiceText(event.target.value)}
          className="mt-1.5 w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
          placeholder="请说明具体情况，便于运营处理。"
        />
      </Modal>
    </div>
  )
}
