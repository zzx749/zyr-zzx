import { Check, Camera, MapPin } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'

export function OwnerHandoverPage() {
  const { state, currentUser, pickupOrder, confirmReturnByStore } = useAppData()
  const { toast } = useToast()
  if (!currentUser) return null

  const handoverOrders = state.orders.filter(
    (order) =>
      order.ownerId === currentUser.id &&
      (order.status === 'AWAITING_PICKUP' || order.status === 'RETURN_REQUESTED'),
  )

  const run = (label: string, action: () => { ok: boolean; message?: string }) => {
    const result = action()
    toast({
      title: result.ok ? label : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Handover"
        title="交车与还车"
        description="核对取车与还车信息，确认交接后订单进入下一状态。照片上传将在正式版本接入文件服务。"
        actions={<Badge tone="brand">{handoverOrders.length} 笔待交接</Badge>}
      />

      {handoverOrders.length === 0 ? (
        <EmptyState
          title="暂无待交接订单"
          description="待取车和待还车订单会出现在这里。"
        />
      ) : (
        <div className="space-y-3">
          {handoverOrders.map((order) => {
            const bike = state.bikes.find((item) => item.id === order.bikeModelId)
            const store = state.stores.find((item) => item.id === order.pickupStoreId)
            const isReturn = order.status === 'RETURN_REQUESTED'
            return (
              <article key={order.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="num text-xs text-ink-3">{order.orderNo}</p>
                      <Badge tone={isReturn ? 'warning' : 'brand'}>
                        {isReturn ? '待还车' : '待交车'}
                      </Badge>
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-ink">
                      {bike?.name} · {order.renter.name}
                    </h2>
                    <p className="mt-1 text-xs text-ink-3">
                      {formatDateRange(order.startDate, order.endDate)} · {order.rentalDays} 天
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-ink-3">
                      <MapPin size={12} />
                      {store?.name} · {store?.address}
                    </p>
                    {isReturn && order.earlyReturnRequest ? (
                      <p className="mt-2 rounded-lg bg-warm-50 px-3 py-2 text-xs text-ink-2">
                        还车申请：{order.earlyReturnRequest.isEarly ? '提前还车' : '到期还车'} ·{' '}
                        {order.earlyReturnRequest.settlementNote}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toast({
                          title: '照片上传为演示入口',
                          description: '正式版本将接入文件存储与交接凭证。',
                          tone: 'info',
                        })
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:border-brand-200"
                    >
                      <Camera size={14} />
                      上传照片
                    </button>
                    <Button
                      size="sm"
                      onClick={() =>
                        run(isReturn ? '已确认还车' : '已确认交车', () =>
                          isReturn ? confirmReturnByStore(order.id) : pickupOrder(order.id),
                        )
                      }
                      iconLeft={<Check size={14} />}
                    >
                      {isReturn ? '确认还车' : '确认交车'}
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
