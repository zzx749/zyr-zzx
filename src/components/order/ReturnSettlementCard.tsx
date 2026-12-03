import { Clock3, HandCoins } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { formatMoney } from '@/domain/money'
import { formatShanghaiDateTime } from '@/domain/rentalTime'
import { calculateReturnSettlement } from '@/domain/returnSettlement'
import type { BikeModel, Order, ReturnSettlement } from '@/domain/types'

function getSettlement(
  order: Order,
  bike?: BikeModel,
): ReturnSettlement | null {
  if (order.returnSettlement) return order.returnSettlement
  if (
    order.schemaVersion !== 2 ||
    !order.endAt ||
    !order.actualEndAt
  ) {
    return null
  }
  try {
    return calculateReturnSettlement({
      agreedEndAt: order.endAt,
      actualEndAt: order.actualEndAt,
      hourlyCents: bike?.pricing.hourlyCents,
      now: new Date(),
    })
  } catch {
    return null
  }
}

export function ReturnSettlementCard({
  order,
  bike,
}: {
  order: Order
  bike?: BikeModel
}) {
  const settlement = getSettlement(order, bike)
  if (!settlement) return null

  const isNegotiation = settlement.status === 'NEGOTIATION_REQUIRED'
  const fee = settlement.overtimeFeeCents

  return (
    <section className="surface-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock3 size={16} className="text-brand-600" />
          <h2 className="text-sm font-semibold text-ink">还车结算</h2>
        </div>
        <Badge tone={isNegotiation ? 'warning' : 'success'}>
          {isNegotiation
            ? '超时费用待协商'
            : settlement.billedOvertimeHours > 0
              ? '已计算超时费'
              : '未产生超时费'}
        </Badge>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-ink-3">约定结束时间</dt>
          <dd className="mt-1 text-ink">
            {formatShanghaiDateTime(settlement.agreedEndAt) ??
              settlement.agreedEndAt}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">实际归还时间</dt>
          <dd className="mt-1 text-ink">
            {settlement.actualEndAt
              ? formatShanghaiDateTime(settlement.actualEndAt) ??
                settlement.actualEndAt
              : '待记录'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">超时分钟</dt>
          <dd className="mt-1 text-ink">
            {settlement.overtimeMinutes} 分钟
            <span className="ml-1 text-xs text-ink-3">
              （{settlement.graceMinutes} 分钟内免费）
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">计费小时</dt>
          <dd className="mt-1 text-ink">
            {settlement.billedOvertimeHours} 小时
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">小时租金</dt>
          <dd className="mt-1 text-ink">
            {settlement.hourlyRateCents
              ? `${formatMoney(settlement.hourlyRateCents)} / 小时`
              : '车辆未配置小时租金'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">超时费用</dt>
          <dd className="mt-1">
            {isNegotiation ? (
              <span className="inline-flex items-center gap-1 text-warning">
                <HandCoins size={14} />
                待双方协商
              </span>
            ) : (
              <span className="num font-medium text-ink">
                {formatMoney(fee ?? 0)}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {settlement.note ? (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-warning">
          {settlement.note}
        </p>
      ) : null}
    </section>
  )
}
