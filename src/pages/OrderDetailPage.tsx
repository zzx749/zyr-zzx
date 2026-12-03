import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Camera,
  CheckCircle2,
  Copy,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react'
import { HandoverPlanCard } from '@/components/order/HandoverPlanCard'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { OrderTimeline } from '@/components/order/OrderTimeline'
import { PhotoUpload } from '@/components/order/PhotoUpload'
import { ReturnSettlementCard } from '@/components/order/ReturnSettlementCard'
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
import {
  formatShanghaiDateTime,
  parseShanghaiDateTime,
} from '@/domain/rentalTime'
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

const extensionTimeOptions = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2)
  const minute = index % 2 === 0 ? '00' : '30'
  const value = `${String(hour).padStart(2, '0')}:${minute}`
  return { value, label: value }
})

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
    submitOrderReview,
    currentUser,
    refreshExpiredOrders,
  } = useAppData()
  const { toast } = useToast()
  const order = orderId ? getOrder(orderId) : undefined

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState(cancelReasons[0])
  const [extensionOpen, setExtensionOpen] = useState(false)
  const [newEndDate, setNewEndDate] = useState('')
  const [newEndTime, setNewEndTime] = useState('10:00')
  const [earlyReturnOpen, setEarlyReturnOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [pickupOpen, setPickupOpen] = useState(false)
  const [handoverPhotos, setHandoverPhotos] = useState<string[]>([])
  const [handoverNote, setHandoverNote] = useState('')
  const [serviceOpen, setServiceOpen] = useState<'complaint' | 'refund' | null>(null)
  const [serviceText, setServiceText] = useState('')
  const [serviceEvidence, setServiceEvidence] = useState<string[]>([])
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewContent, setReviewContent] = useState('')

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
  const owner = state.users.find((item) => item.id === order.ownerId)
  const orderRefunds = state.refunds.filter((item) => item.orderId === order.id)
  const orderComplaints = state.complaints.filter(
    (item) => item.orderId === order.id,
  )
  const scheduleLabel =
    order.startAt && order.endAt
      ? `${formatShanghaiDateTime(order.startAt) ?? order.startAt} — ${
          formatShanghaiDateTime(order.endAt) ?? order.endAt
        }`
      : `${formatDateRange(order.startDate, order.endDate)} · ${order.rentalDays} 天`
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
    setNewEndTime(
      order.endAt
        ? formatShanghaiDateTime(order.endAt)?.slice(11, 16) ?? '10:00'
        : '10:00',
    )
    setExtensionOpen(true)
  }

  const handleExtension = () => {
    const newEndAt =
      order.schemaVersion === 2
        ? parseShanghaiDateTime(`${newEndDate}T${newEndTime}`)
        : undefined
    if (order.schemaVersion === 2 && !newEndAt) {
      toast({ title: '请选择有效的续租日期和时间', tone: 'error' })
      return
    }
    const result = requestExtension(
      order.id,
      newEndDate,
      newEndAt ?? undefined,
    )
    if (!result.ok) {
      toast({
        title: '续租失败',
        description: result.message,
        tone: 'error',
      })
      return
    }
    setExtensionOpen(false)
    toast({
      title: '续租申请已提交',
      description: '等待车主审批，审批通过前原订单结束时间不会改变。',
      tone: 'success',
    })
  }

  const handleEarlyReturn = () => {
    const result = requestEarlyReturn(order.id, {
      photos: handoverPhotos,
      note: handoverNote,
    })
    setEarlyReturnOpen(false)
    if (result.ok) {
      setHandoverPhotos([])
      setHandoverNote('')
    }
    toast({
      title: result.ok ? '提前还车申请已提交' : '申请失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handlePickup = () => {
    const result = pickupOrder(order.id, {
      photos: handoverPhotos,
      note: handoverNote,
    })
    if (!result.ok) {
      toast({ title: '取车确认失败', description: result.message, tone: 'error' })
      return
    }
    setPickupOpen(false)
    setHandoverPhotos([])
    setHandoverNote('')
    toast({ title: '已确认取车', description: '交接照片已保存到订单。', tone: 'success' })
  }

  const handleReturn = () => {
    const result = requestEarlyReturn(order.id, {
      photos: handoverPhotos,
      note: handoverNote,
    })
    setReturnOpen(false)
    if (result.ok) {
      setHandoverPhotos([])
      setHandoverNote('')
    }
    toast({
      title: result.ok ? '还车申请已提交' : '还车失败',
      description: result.ok ? '等待车主确认交接后订单完成。' : result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handleReview = () => {
    const result = submitOrderReview(order.id, reviewRating, reviewContent)
    toast({
      title: result.ok ? '评价已提交' : '评价失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
    if (result.ok) setReviewContent('')
  }

  const handleService = () => {
    if (!serviceText.trim()) {
      toast({ title: '请填写说明', tone: 'error' })
      return
    }
    const result =
      serviceOpen === 'refund'
        ? submitRefund({ orderId: order.id, reason: serviceText.trim() })
        : submitComplaint({
            orderId: order.id,
            subject: '订单服务反馈',
            description: serviceText.trim(),
            evidence: serviceEvidence,
          })
    setServiceOpen(null)
    setServiceText('')
    setServiceEvidence([])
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
                <p className="mt-1 text-sm text-ink-2">{scheduleLabel}</p>
              </div>
              <p className="num text-lg font-semibold text-ink">
                {formatMoney(order.quote.totalChargeCents)}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <Badge tone="neutral">车主 {owner?.name ?? '个人车主'}</Badge>
              <Badge tone="outline">线下自行交接</Badge>
              {order.handover?.pickup ? <Badge tone="success">已确认取车交接</Badge> : null}
              {order.handover?.return ? <Badge tone="success">已确认还车交接</Badge> : null}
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
                <dt className="text-xs text-ink-3">车主</dt>
                <dd className="mt-1 text-ink">
                  {owner?.name ?? '个人车主'}
                  <span className="mt-1 block text-xs text-ink-3">
                    {owner?.ownerVerification.status === 'APPROVED' ? '个人认证车主' : '认证审核中'}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">交接方式</dt>
                <dd className="mt-1 text-ink">
                  线下自行约定
                  <span className="mt-1 block text-xs text-ink-3">
                    通过订单沟通取车、还车地点与时间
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

          <HandoverPlanCard
            order={order}
            editable={
              order.status === 'PENDING_CONFIRMATION' ||
              order.status === 'AWAITING_PICKUP' ||
              order.status === 'IN_USE' ||
              order.status === 'RETURN_REQUESTED'
            }
          />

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
                <p>
                  原结束：
                  {pendingExtension.oldEndAt
                    ? formatShanghaiDateTime(pendingExtension.oldEndAt)
                    : pendingExtension.oldEndDate}
                </p>
                <p>
                  新结束：
                  {pendingExtension.newEndAt
                    ? formatShanghaiDateTime(pendingExtension.newEndAt)
                    : pendingExtension.newEndDate}
                </p>
                <p>
                  调整金额：{formatMoney(pendingExtension.adjustmentCents)}
                </p>
              </div>
              {currentUser?.roles.includes('OWNER') ? (
                <Link
                  to="/owner/orders"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                >
                  前往车主中心审核
                  <ArrowRight size={13} />
                </Link>
              ) : null}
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
              {earlyReturn.status === 'PENDING' && currentUser?.roles.includes('OWNER') ? (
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

          {order.schemaVersion === 2 &&
          (order.status === 'RETURN_REQUESTED' ||
            order.status === 'COMPLETED') ? (
            <ReturnSettlementCard order={order} bike={bike} />
          ) : null}

          {order.status === 'COMPLETED' && order.returnInfo ? (
            <section className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
              <h2 className="text-sm font-semibold text-brand-900">还车完成</h2>
              <p className="mt-2 text-xs leading-6 text-brand-900/70">
                还车确认时间：{formatDateTime(order.returnInfo.returnedAt)} · 线下与车主完成交接
              </p>
              <p className="mt-1 text-xs leading-6 text-brand-900/70">
                押金已模拟退还。{order.returnInfo.isEarly ? '本单为提前还车。' : ''}
              </p>
            </section>
          ) : null}

          {order.handover?.pickup || order.handover?.return ? (
            <section className="surface-card p-5">
              <div className="flex items-center gap-2">
                <Camera size={16} className="text-brand-600" />
                <h2 className="text-sm font-semibold text-ink">线下交接记录</h2>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <HandoverRecord
                  title="取车交接"
                  record={order.handover?.pickup}
                />
                <HandoverRecord
                  title="还车交接"
                  record={order.handover?.return}
                />
              </div>
            </section>
          ) : null}

          {order.status === 'COMPLETED' ? (
            <section className="surface-card p-5">
              <div className="flex items-center gap-2">
                <Star size={16} className="text-rating" />
                <h2 className="text-sm font-semibold text-ink">订单评价</h2>
              </div>
              {order.review ? (
                <div className="mt-4 rounded-xl bg-warm-50 p-4">
                  <p className="text-rating">{'★'.repeat(order.review.rating)}</p>
                  <p className="mt-2 text-sm leading-7 text-ink-2">
                    {order.review.content || '未填写文字评价。'}
                  </p>
                  <p className="mt-2 text-[11px] text-ink-3">
                    {formatDateTime(order.review.createdAt)}
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        onClick={() => setReviewRating(score)}
                        className="rounded p-1"
                        aria-label={`${score} 星`}
                      >
                        <Star
                          size={20}
                          className={
                            score <= reviewRating
                              ? 'fill-rating text-rating'
                              : 'text-line-strong'
                          }
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs text-ink-3">{reviewRating} 星</span>
                  </div>
                  <textarea
                    rows={3}
                    value={reviewContent}
                    onChange={(event) => setReviewContent(event.target.value)}
                    placeholder="说说车辆状况、交接体验和车主沟通情况。"
                    className="w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
                  />
                  <Button size="sm" onClick={handleReview} iconLeft={<CheckCircle2 size={14} />}>
                    提交评价
                  </Button>
                </div>
              )}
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

          {orderRefunds.length > 0 || orderComplaints.length > 0 ? (
            <section className="surface-card p-5">
              <h2 className="text-sm font-semibold text-ink">售后进度</h2>
              <div className="mt-3 space-y-3">
                {orderRefunds.map((refund) => (
                  <div
                    key={refund.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-warm-50 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-ink">
                        退款申请 · {formatMoney(refund.amountCents)}
                      </p>
                      <p className="mt-0.5 text-ink-3">
                        {refund.reason} · {formatDateTime(refund.createdAt)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        refund.status === 'REFUNDED'
                          ? 'success'
                          : refund.status === 'REJECTED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {refund.status === 'PENDING'
                        ? '待审核'
                        : refund.status === 'APPROVED'
                          ? '已通过'
                          : refund.status === 'REFUNDED'
                            ? '已退款'
                            : '已驳回'}
                    </Badge>
                  </div>
                ))}
                {orderComplaints.map((complaint) => (
                  <div
                    key={complaint.id}
                    className="rounded-xl bg-warm-50 px-4 py-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-ink">{complaint.subject}</p>
                      <Badge
                        tone={
                          complaint.status === 'RESOLVED'
                            ? 'success'
                            : complaint.status === 'REJECTED'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {complaint.status === 'PENDING'
                          ? '待处理'
                          : complaint.status === 'IN_REVIEW'
                            ? '处理中'
                            : complaint.status === 'RESOLVED'
                              ? '已解决'
                              : '已驳回'}
                      </Badge>
                    </div>
                    {complaint.resolution ? (
                      <p className="mt-2 text-ink-2">处理结果：{complaint.resolution}</p>
                    ) : null}
                  </div>
                ))}
              </div>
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
              {order.status === 'PENDING_OWNER_ACCEPTANCE'
                ? '预约申请已提交，等待车主接受。车主接受前车辆时间段不会被锁定。'
                : order.status === 'PENDING_PAYMENT'
                  ? order.schemaVersion === 2
                    ? '车主已接受预约，请在支付截止前完成模拟支付。'
                    : '请在 15 分钟内完成模拟支付，超时订单会自动取消。'
                  : order.status === 'REJECTED'
                    ? '车主拒绝了本次预约申请，时间段已释放，可以重新预约。'
                    : order.status === 'PAYMENT_EXPIRED'
                      ? '支付已超时，预约时间段已释放，可以重新预约。'
                      : order.status === 'PENDING_CONFIRMATION'
                        ? '历史流程：支付已完成，等待车主接受租赁申请。'
                        : order.status === 'AWAITING_PICKUP'
                          ? '车主已接受申请，请通过订单与车主约定线下取车时间与地点。'
                          : order.status === 'IN_USE'
                            ? '租赁中，可申请续租、提前还车或正常还车。'
                            : order.status === 'COMPLETED'
                              ? '订单已完成，可以再次租赁同款车型。'
                              : '订单已取消，可以重新选车。'}
            </p>
            {order.schemaVersion === 2 &&
            order.status === 'PENDING_PAYMENT' &&
            order.paymentDeadline ? (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-warning">
                支付截止：
                {formatShanghaiDateTime(order.paymentDeadline)}
              </p>
            ) : null}

            <div className="mt-4 space-y-2">
              {order.status === 'PENDING_OWNER_ACCEPTANCE' ? (
                <>
                  <div className="rounded-xl bg-brand-50 px-3 py-3 text-xs leading-6 text-brand-900/75">
                    等待车主 {owner?.name ?? ''} 接受预约。接受后需在 15
                    分钟内完成支付。
                  </div>
                  <Button
                    variant="danger"
                    fullWidth
                    onClick={() => setCancelOpen(true)}
                  >
                    取消预约申请
                  </Button>
                </>
              ) : null}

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
                      与车主线下交接
                    </p>
                    <p className="mt-1">
                      请与车主 {owner?.name ?? ''}（{owner?.phone ?? '电话见订单'}）沟通，自行约定取车地点和时间。
                    </p>
                    <p>取车时核对车辆状况，并上传交接照片留存。</p>
                  </div>
                  <Button
                    fullWidth
                    onClick={() => {
                      setHandoverPhotos([])
                      setHandoverNote('')
                      setPickupOpen(true)
                    }}
                    iconLeft={<Camera size={14} />}
                  >
                    确认取车并上传照片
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
                      续租申请待审核，车主确认后可更新租期。
                    </div>
                  ) : (
                    <Button variant="secondary" fullWidth onClick={openExtension}>
                      申请续租
                    </Button>
                  )}
                  {earlyReturn?.status === 'PENDING' ? (
                    <div className="rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-warning">
                      提前还车申请待车主确认。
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

              {order.status === 'COMPLETED' ||
              order.status === 'CANCELLED' ||
              order.status === 'REJECTED' ||
              order.status === 'PAYMENT_EXPIRED' ? (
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

          {currentUser?.roles.includes('OWNER') ? (
            <section className="rounded-2xl border border-line bg-white p-5">
              <Link
                to="/owner/orders"
                className="flex items-center justify-between gap-3 text-sm font-medium text-ink hover:text-brand-700"
              >
                车主中心订单
                <ArrowRight size={15} />
              </Link>
              <p className="mt-2 text-xs leading-6 text-ink-3">
                作为车主处理租赁申请、线下交车、续租与还车确认。
              </p>
            </section>
          ) : null}
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="取消订单"
        description={
          order.status === 'PENDING_PAYMENT' ||
          order.status === 'PENDING_OWNER_ACCEPTANCE'
            ? '当前订单未支付，取消不会产生退款。'
            : '已支付订单取消后将模拟全额退款，并释放预约时段。'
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
        <div className={order.schemaVersion === 2 ? 'grid gap-4 sm:grid-cols-2' : ''}>
          <Input
            label="新的结束日期"
            type="date"
            min={
              order.schemaVersion === 2
                ? order.endDate
                : addDaysToDateString(order.endDate, 1)
            }
            max={getMaxEndDate(order.startDate)}
            value={newEndDate}
            onChange={(event) => setNewEndDate(event.target.value)}
          />
          {order.schemaVersion === 2 ? (
            <Select
              label="新的结束时间"
              value={newEndTime}
              onChange={(event) => setNewEndTime(event.target.value)}
              options={extensionTimeOptions}
            />
          ) : null}
        </div>
        <p className="mt-3 text-xs leading-5 text-ink-3">
          {order.schemaVersion === 2 && order.endAt
            ? `原结束时间：${formatShanghaiDateTime(order.endAt)}。续租新增时间段至少 60 分钟，按 30 分钟粒度选择。`
            : '续租后总租期不能超过 90 天，需补交租金差额。'}
        </p>
      </Modal>

      <Modal
        open={pickupOpen}
        onClose={() => setPickupOpen(false)}
        title="确认取车交接"
        description="请核对车辆状况后上传交接照片，确认后订单进入租赁中。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPickupOpen(false)}>
              取消
            </Button>
            <Button onClick={handlePickup} iconLeft={<CheckCircle2 size={15} />}>
              确认取车
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="rounded-xl bg-warm-50 p-4 text-xs leading-6 text-ink-2">
            与车主 {owner?.name ?? '车主'} 线下见面后，检查车辆外观、电量和配件，
            拍照留存后完成取车确认。
          </p>
          <PhotoUpload
            value={handoverPhotos}
            onChange={setHandoverPhotos}
            label="取车交接照片"
          />
          <label className="block text-sm font-medium text-ink">
            交接备注（选填）
            <textarea
              rows={2}
              value={handoverNote}
              onChange={(event) => setHandoverNote(event.target.value)}
              placeholder="例如：取车地点、电量、随车配件等"
              className="mt-1.5 w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
        </div>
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
        <div className="space-y-4">
          <div className="rounded-xl bg-warm-50 p-4 text-sm leading-7 text-ink-2">
            预计还车时间：现在
            <br />
            {order.schemaVersion === 2
              ? '提交时会记录当前时间为实际归还时间；超时费用由车主确认时独立结算。'
              : '结算说明：押金退还，未使用租金不退，无违约金（演示规则）。'}
            <br />
            车辆归还确认后，订单进入已完成状态。
          </div>
          <PhotoUpload
            value={handoverPhotos}
            onChange={setHandoverPhotos}
            label="还车交接照片"
          />
          <label className="block text-sm font-medium text-ink">
            交接备注（选填）
            <textarea
              rows={2}
              value={handoverNote}
              onChange={(event) => setHandoverNote(event.target.value)}
              placeholder="例如：还车地点、车辆状况等"
              className="mt-1.5 w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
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
        <div className="space-y-4">
          <div className="rounded-xl bg-warm-50 p-4 text-sm leading-7 text-ink-2">
            请与车主线下完成车辆交接，上传还车照片后提交申请，等待车主确认。
            {order.schemaVersion === 2
              ? '提交时会记录当前时间为实际归还时间；超时费用由车主确认时独立结算。'
              : '确认后押金按平台规则模拟退还，订单进入已完成状态。'}
            {order.schemaVersion === 2 && order.endAt
              ? new Date() < new Date(order.endAt)
                ? (
                    <span className="mt-2 block text-warning">
                      当前尚未到约定结束时间，正常还车也会按提前还车记录。
                    </span>
                  )
                : null
              : order.endDate && new Date() < new Date(`${order.endDate}T00:00:00`) ? (
                  <span className="mt-2 block text-warning">
                    当前尚未到计划结束日期，正常还车也会按提前还车记录。
                  </span>
                ) : null}
          </div>
          <PhotoUpload
            value={handoverPhotos}
            onChange={setHandoverPhotos}
            label="还车交接照片"
          />
          <label className="block text-sm font-medium text-ink">
            交接备注（选填）
            <textarea
              rows={2}
              value={handoverNote}
              onChange={(event) => setHandoverNote(event.target.value)}
              placeholder="例如：还车地点、车辆状况、随车配件等"
              className="mt-1.5 w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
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
        {serviceOpen === 'complaint' ? (
          <PhotoUpload
            className="mt-4"
            value={serviceEvidence}
            onChange={setServiceEvidence}
            label="证据照片"
            hint="照片会与投诉记录关联，运营人员可在后台查看。"
          />
        ) : null}
      </Modal>
    </div>
  )
}

function HandoverRecord({
  title,
  record,
}: {
  title: string
  record?: {
    photos: string[]
    note?: string
    confirmedAt: string
    confirmedBy: 'TENANT' | 'OWNER'
  }
}) {
  if (!record) {
    return (
      <div className="rounded-xl border border-dashed border-line p-4 text-xs text-ink-3">
        {title}尚未确认
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-ink">{title}</p>
        <Badge tone="outline">
          {record.confirmedBy === 'OWNER' ? '车主确认' : '租客确认'}
        </Badge>
      </div>
      <p className="mt-1 text-[11px] text-ink-3">
        {formatDateTime(record.confirmedAt)}
      </p>
      {record.note ? (
        <p className="mt-2 text-xs leading-5 text-ink-2">{record.note}</p>
      ) : null}
      {record.photos.length > 0 ? (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {record.photos.map((photo, index) => (
            <a
              key={`${photo.slice(0, 24)}-${index}`}
              href={photo}
              target="_blank"
              rel="noreferrer"
              className="aspect-square overflow-hidden rounded-lg border border-line"
            >
              <img
                src={photo}
                alt={`${title}照片 ${index + 1}`}
                className="h-full w-full object-cover"
              />
            </a>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-ink-3">未上传交接照片</p>
      )}
    </div>
  )
}
