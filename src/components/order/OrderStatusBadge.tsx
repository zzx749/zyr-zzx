import {
  Bike,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  CreditCard,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { ORDER_STATUS_META } from '@/domain/orderState'
import type { OrderStatus } from '@/domain/types'
import { Badge } from '@/components/ui/Badge'

const icons: Record<OrderStatus, typeof Clock3> = {
  PENDING_OWNER_ACCEPTANCE: Clock3,
  PENDING_PAYMENT: CreditCard,
  PENDING_CONFIRMATION: Clock3,
  REJECTED: XCircle,
  PAYMENT_EXPIRED: XCircle,
  AWAITING_PICKUP: CalendarCheck2,
  IN_USE: Bike,
  RETURN_REQUESTED: RotateCcw,
  COMPLETED: CheckCircle2,
  CANCELLED: XCircle,
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status]
  const Icon = icons[status]

  return (
    <Badge tone={meta.tone} icon={<Icon size={12} />}>
      {meta.label}
    </Badge>
  )
}
