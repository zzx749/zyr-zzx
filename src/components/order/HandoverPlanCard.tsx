import { useEffect, useState } from 'react'
import { Handshake } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { formatDateTime } from '@/domain/dates'
import type { Order } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

export function HandoverPlanCard({
  order,
  editable = false,
}: {
  order: Order
  editable?: boolean
}) {
  const { updateHandoverPlan } = useAppData()
  const { toast } = useToast()
  const [location, setLocation] = useState(order.handoverPlan?.location ?? '')
  const [time, setTime] = useState(order.handoverPlan?.time ?? '')
  const [note, setNote] = useState(order.handoverPlan?.note ?? '')

  useEffect(() => {
    setLocation(order.handoverPlan?.location ?? '')
    setTime(order.handoverPlan?.time ?? '')
    setNote(order.handoverPlan?.note ?? '')
  }, [order.handoverPlan?.updatedAt, order.handoverPlan?.location, order.handoverPlan?.note, order.handoverPlan?.time])

  const handleSave = () => {
    const result = updateHandoverPlan(order.id, { location, time, note })
    toast({
      title: result.ok ? '交接约定已保存' : '保存失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <section className="surface-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Handshake size={16} className="text-brand-600" />
          <h2 className="text-sm font-semibold text-ink">线下交接约定</h2>
        </div>
        {order.handoverPlan ? (
          <Badge tone="outline">
            {order.handoverPlan.updatedBy === 'OWNER' ? '车主更新' : '租客更新'} ·{' '}
            {formatDateTime(order.handoverPlan.updatedAt)}
          </Badge>
        ) : null}
      </div>

      {order.handoverPlan ? (
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-3">交接地点</dt>
            <dd className="mt-1 text-ink">{order.handoverPlan.location}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-3">交接时间</dt>
            <dd className="mt-1 text-ink">{order.handoverPlan.time}</dd>
          </div>
          {order.handoverPlan.note ? (
            <div className="sm:col-span-2">
              <dt className="text-xs text-ink-3">补充说明</dt>
              <dd className="mt-1 text-ink-2">{order.handoverPlan.note}</dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="mt-3 text-xs leading-6 text-ink-3">
          尚未约定。双方可通过订单填写交接地点和时间，平台不提供统一取还车点。
        </p>
      )}

      {editable ? (
        <div className="mt-4 space-y-3 rounded-xl bg-warm-50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="交接地点"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="例如：东湖大学南门"
            />
            <Input
              label="交接时间"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              placeholder="例如：12月3日 18:30"
            />
          </div>
          <Input
            label="补充说明（选填）"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="例如：车牌、联系电话、车辆停放位置"
          />
          <div className="flex justify-end">
            <Button size="sm" onClick={handleSave}>
              保存交接约定
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
