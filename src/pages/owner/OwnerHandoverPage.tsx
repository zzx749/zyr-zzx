import { useState } from 'react'
import { Camera, Check, MapPin } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { PhotoUpload } from '@/components/order/PhotoUpload'
import { ReturnSettlementCard } from '@/components/order/ReturnSettlementCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange, formatDateTime } from '@/domain/dates'
import type { Order } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

type HandoverTarget = {
  order: Order
  mode: 'pickup' | 'return'
}

export function OwnerHandoverPage() {
  const { state, currentUser, pickupOrder, confirmReturnByStore } = useAppData()
  const { toast } = useToast()
  const [target, setTarget] = useState<HandoverTarget | null>(null)
  const [photos, setPhotos] = useState<string[]>([])
  const [note, setNote] = useState('')
  if (!currentUser) return null

  const handoverOrders = state.orders.filter(
    (order) =>
      order.ownerId === currentUser.id &&
      (order.status === 'AWAITING_PICKUP' || order.status === 'RETURN_REQUESTED'),
  )

  const openHandover = (order: Order, mode: 'pickup' | 'return') => {
    setTarget({ order, mode })
    setPhotos([])
    setNote('')
  }

  const confirmHandover = () => {
    if (!target) return
    const result =
      target.mode === 'return'
        ? confirmReturnByStore(target.order.id, { photos, note })
        : pickupOrder(target.order.id, { photos, note })
    if (result.ok) {
      setTarget(null)
      setPhotos([])
      setNote('')
    }
    toast({
      title: result.ok
        ? target.mode === 'return'
          ? '已确认还车'
          : '已确认交车'
        : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Handover"
        title="线下交车与还车"
        description="与租客自行约定取还车地点和时间，核对车辆后上传交接照片并确认。平台不安排工作人员现场交接。"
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
            const isReturn = order.status === 'RETURN_REQUESTED'
            const handover = isReturn ? order.handover?.return : order.handover?.pickup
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
                      与租客 {order.renter.phone} 线下自行约定交接地点
                    </p>
                    {isReturn && order.earlyReturnRequest ? (
                      <p className="mt-2 rounded-lg bg-warm-50 px-3 py-2 text-xs text-ink-2">
                        还车申请：{order.earlyReturnRequest.isEarly ? '提前还车' : '到期还车'} ·{' '}
                        {order.earlyReturnRequest.settlementNote}
                      </p>
                    ) : null}
                    {order.earlyReturnRequest?.note ? (
                      <p className="mt-1 text-xs text-ink-3">
                        租客备注：{order.earlyReturnRequest.note}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!handover ? (
                      <Button
                        size="sm"
                        onClick={() => openHandover(order, isReturn ? 'return' : 'pickup')}
                        iconLeft={<Camera size={14} />}
                      >
                        {isReturn ? '核对并确认还车' : '核对并确认交车'}
                      </Button>
                    ) : (
                      <Badge tone="success" icon={<Check size={12} />}>
                        {formatDateTime(handover.confirmedAt)} 已确认
                      </Badge>
                    )}
                  </div>
                </div>
                {isReturn ? (
                  <div className="mt-4">
                    <ReturnSettlementCard order={order} bike={bike} />
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target?.mode === 'return' ? '确认还车交接' : '确认交车'}
        description={
          target
            ? `${target.order.renter.name} · ${target.order.orderNo}`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>
              取消
            </Button>
            <Button onClick={confirmHandover} iconLeft={<Check size={15} />}>
              确认交接
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="rounded-xl bg-warm-50 p-4 text-xs leading-6 text-ink-2">
            请在双方在场时核对车辆外观、电量、配件与租期，拍照留存后确认。
            照片会保存到该订单，供双方和运营人员后续查看。
          </p>
          <PhotoUpload
            value={photos}
            onChange={setPhotos}
            label={target?.mode === 'return' ? '还车交接照片' : '交车交接照片'}
          />
          <label className="block text-sm font-medium text-ink">
            交接备注（选填）
            <textarea
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="例如：车辆状况、电量、随车配件、交接地点"
              className="mt-1.5 w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
        </div>
      </Modal>
    </div>
  )
}
