import {
  Banknote,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  CreditCard,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { formatDateTime } from '@/domain/dates'
import type { OrderEvent, OrderEventType } from '@/domain/types'

const eventMeta: Record<
  OrderEventType,
  { label: string; icon: typeof Clock3; tone: string }
> = {
  CREATED: { label: '订单已创建', icon: Clock3, tone: 'bg-warm-100 text-ink-2' },
  PAID: { label: '模拟支付成功', icon: CreditCard, tone: 'bg-brand-50 text-brand-700' },
  PAYMENT_FAILED: { label: '支付失败', icon: XCircle, tone: 'bg-red-50 text-danger' },
  CONFIRMED: {
    label: '车主已接受租赁申请',
    icon: CalendarCheck2,
    tone: 'bg-sky-50 text-info',
  },
  PICKED_UP: { label: '已确认取车', icon: Banknote, tone: 'bg-brand-50 text-brand-700' },
  EXTENSION_REQUESTED: {
    label: '提交续租申请',
    icon: RotateCcw,
    tone: 'bg-amber-50 text-warning',
  },
  EXTENSION_APPROVED: {
    label: '续租审核通过',
    icon: CheckCircle2,
    tone: 'bg-brand-50 text-brand-700',
  },
  EARLY_RETURN_REQUESTED: {
    label: '提交提前还车申请',
    icon: RotateCcw,
    tone: 'bg-amber-50 text-warning',
  },
  RETURN_REQUESTED: {
    label: '提交还车申请',
    icon: RotateCcw,
    tone: 'bg-amber-50 text-warning',
  },
  EARLY_RETURN_APPROVED: {
    label: '提前还车已确认',
    icon: CheckCircle2,
    tone: 'bg-brand-50 text-brand-700',
  },
  RETURNED: {
    label: '车辆已归还',
    icon: CheckCircle2,
    tone: 'bg-brand-50 text-brand-700',
  },
  REJECTED: {
    label: '车主拒绝预约',
    icon: XCircle,
    tone: 'bg-red-50 text-danger',
  },
  CANCELLED: { label: '订单已取消', icon: XCircle, tone: 'bg-red-50 text-danger' },
  EXPIRED: { label: '支付超时自动取消', icon: XCircle, tone: 'bg-red-50 text-danger' },
  PAYMENT_EXPIRED: {
    label: '支付超时',
    icon: XCircle,
    tone: 'bg-red-50 text-danger',
  },
}

const actorLabel: Record<OrderEvent['actor'], string> = {
  USER: '租客',
  OWNER: '车主',
  STORE: '门店（历史）',
  SYSTEM: '系统',
}

export function OrderTimeline({ events }: { events: OrderEvent[] }) {
  const ordered = [...events].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  )

  return (
    <ol className="space-y-0">
      {ordered.map((event, index) => {
        const meta = eventMeta[event.type]
        const Icon = meta.icon
        return (
          <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
            {index < ordered.length - 1 ? (
              <span className="absolute left-[15px] top-8 h-[calc(100%-24px)] w-px bg-line" />
            ) : null}
            <span
              className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ${meta.tone}`}
            >
              <Icon size={15} />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm font-medium text-ink">{meta.label}</p>
              <p className="mt-0.5 text-xs text-ink-3">
                {formatDateTime(event.at)} · {actorLabel[event.actor]}
              </p>
              {event.note ? (
                <p className="mt-1 text-xs leading-5 text-ink-2">{event.note}</p>
              ) : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
