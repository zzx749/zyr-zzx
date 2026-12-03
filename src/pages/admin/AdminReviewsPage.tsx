import { Star } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateTime } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminReviewsPage() {
  const { state } = useAppData()
  const reviewedOrders = state.orders
    .filter((order) => order.review)
    .sort(
      (a, b) =>
        new Date(b.review?.createdAt ?? 0).getTime() -
        new Date(a.review?.createdAt ?? 0).getTime(),
    )
  const average =
    reviewedOrders.length > 0
      ? reviewedOrders.reduce((sum, order) => sum + (order.review?.rating ?? 0), 0) /
        reviewedOrders.length
      : 0

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Reviews"
        title="评价管理"
        description="查看租客在订单完成后提交的真实评价，用于车辆与车主服务质量监督。"
        actions={
          <Badge tone="brand" icon={<Star size={12} />}>
            {reviewedOrders.length} 条评价 · 平均 {average.toFixed(1)} 分
          </Badge>
        }
      />

      {reviewedOrders.length === 0 ? (
        <EmptyState
          title="暂无订单评价"
          description="租客完成订单后可以在订单详情中提交评价。"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {reviewedOrders.map((order) => {
            const bike = state.bikes.find((item) => item.id === order.bikeModelId)
            const owner = state.users.find((item) => item.id === order.ownerId)
            const renter = state.users.find((item) => item.id === order.userId)
            return (
              <article
                key={order.id}
                className="rounded-2xl border border-line bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      {bike?.name ?? '车辆'}
                    </h2>
                    <p className="mt-1 text-xs text-ink-3">
                      车主 {owner?.name ?? '—'} · 租客 {renter?.name ?? '—'}
                    </p>
                  </div>
                  <Badge tone="warning">★ {order.review?.rating}</Badge>
                </div>
                <p className="mt-3 text-sm leading-7 text-ink-2">
                  {order.review?.content || '未填写文字评价。'}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11px] text-ink-3">
                  <span className="num">{order.orderNo}</span>
                  <span>
                    {order.review ? formatDateTime(order.review.createdAt) : ''}
                  </span>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
