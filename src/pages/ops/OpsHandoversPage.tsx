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
        title="交接管理"
        description="查看取车、还车与交接记录。照片凭证在正式版本接入文件服务。"
        actions={<Badge tone="outline">{orders.length} 条记录</Badge>}
      />
      {orders.length === 0 ? (
        <EmptyState title="暂无交接记录" description="待取车、租赁中与还车订单会显示在这里。" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          {orders.map((order) => {
            const bike = state.bikes.find((item) => item.id === order.bikeModelId)
            const store = state.stores.find((item) => item.id === order.pickupStoreId)
            return (
              <div key={order.id} className="flex flex-col gap-2 border-b border-line px-5 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-ink">{bike?.name} · {order.renter.name}</p>
                  <p className="mt-1 text-xs text-ink-3">
                    {formatDateRange(order.startDate, order.endDate)} · {store?.name}
                  </p>
                  {order.returnInfo ? (
                    <p className="mt-1 text-xs text-ink-3">
                      还车时间：{formatDateTime(order.returnInfo.returnedAt)}
                    </p>
                  ) : null}
                </div>
                <Badge tone={order.status === 'RETURN_REQUESTED' ? 'warning' : order.status === 'COMPLETED' ? 'success' : 'brand'}>
                  {order.status === 'RETURN_REQUESTED' ? '待还车' : order.status === 'AWAITING_PICKUP' ? '待取车' : order.status === 'IN_USE' ? '租赁中' : '已完成'}
                </Badge>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
