import { Link } from 'react-router-dom'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateRange, formatDateTime } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'

export function OpsHandoversPage() {
  const { state, currentUser } = useAppData()
  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const orders = state.orders.filter(
    (order) =>
      (!campusId || order.campusId === campusId) &&
      ['AWAITING_PICKUP', 'IN_USE', 'RETURN_REQUESTED', 'COMPLETED'].includes(order.status),
  )

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Handover records"
        title="交接记录"
        description="查看租客与车主线下取车、还车时上传的交接照片与备注，用于订单异常协助和纠纷核查。"
        actions={<Badge tone="outline">{orders.length} 条记录</Badge>}
      />
      {orders.length === 0 ? (
        <EmptyState title="暂无交接记录" description="待取车、租赁中与还车订单会显示在这里。" />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const bike = state.bikes.find((item) => item.id === order.bikeModelId)
            const pickup = order.handover?.pickup
            const returned = order.handover?.return
            return (
              <article key={order.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      {bike?.name} · {order.renter.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-3">
                      {formatDateRange(order.startDate, order.endDate)} · 订单{' '}
                      {order.orderNo}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <HandoverBadge
                        label="取车"
                        confirmedAt={pickup?.confirmedAt}
                        photos={pickup?.photos.length ?? 0}
                      />
                      <HandoverBadge
                        label="还车"
                        confirmedAt={returned?.confirmedAt}
                        photos={returned?.photos.length ?? 0}
                      />
                    </div>
                    {pickup?.note || returned?.note ? (
                      <p className="mt-2 text-xs leading-5 text-ink-2">
                        {pickup?.note ? `取车备注：${pickup.note}` : ''}
                        {pickup?.note && returned?.note ? ' · ' : ''}
                        {returned?.note ? `还车备注：${returned.note}` : ''}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <Badge
                      tone={
                        order.status === 'RETURN_REQUESTED'
                          ? 'warning'
                          : order.status === 'COMPLETED'
                            ? 'success'
                            : 'brand'
                      }
                    >
                      {order.status === 'RETURN_REQUESTED'
                        ? '待还车确认'
                        : order.status === 'AWAITING_PICKUP'
                          ? '待取车'
                          : order.status === 'IN_USE'
                            ? '租赁中'
                            : '已完成'}
                    </Badge>
                    <Link
                      to={`/ops/orders/${order.id}`}
                      className="text-xs font-medium text-brand-700 hover:underline"
                    >
                      查看订单与凭证
                    </Link>
                  </div>
                </div>
                {pickup?.photos.length || returned?.photos.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[...(pickup?.photos ?? []), ...(returned?.photos ?? [])]
                      .slice(0, 6)
                      .map((photo, index) => (
                        <a
                          key={index}
                          href={photo}
                          target="_blank"
                          rel="noreferrer"
                          className="size-16 overflow-hidden rounded-lg border border-line"
                        >
                          <img
                            src={photo}
                            alt={`交接照片 ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </a>
                      ))}
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

function HandoverBadge({
  label,
  confirmedAt,
  photos,
}: {
  label: string
  confirmedAt?: string
  photos: number
}) {
  return (
    <Badge tone={confirmedAt ? 'success' : 'neutral'}>
      {label}：{confirmedAt ? formatDateTime(confirmedAt) : '未确认'}
      {confirmedAt ? ` · ${photos} 张照片` : ''}
    </Badge>
  )
}
