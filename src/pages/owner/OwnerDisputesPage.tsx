import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateTime } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'

const statusLabel = {
  PENDING: '待处理',
  IN_REVIEW: '处理中',
  RESOLVED: '已解决',
  REJECTED: '已驳回',
}

export function OwnerDisputesPage() {
  const { state, currentUser } = useAppData()
  if (!currentUser) return null
  const complaints = state.complaints.filter(
    (complaint) => complaint.ownerId === currentUser.id,
  )

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Disputes"
        title="评价与纠纷"
        description="查看租客投诉、运营处理进度与处理结果。车主不能直接修改平台处理结论。"
      />

      {complaints.length === 0 ? (
        <EmptyState title="暂无纠纷" description="与你的车辆相关的投诉会显示在这里。" />
      ) : (
        <div className="space-y-3">
          {complaints.map((complaint) => (
            <article key={complaint.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">{complaint.subject}</h2>
                  <p className="mt-1 text-xs leading-6 text-ink-2">{complaint.description}</p>
                  <p className="mt-2 text-[11px] text-ink-3">
                    {formatDateTime(complaint.createdAt)} · 订单 {complaint.orderId}
                  </p>
                  {complaint.resolution ? (
                    <p className="mt-2 rounded-lg bg-warm-50 px-3 py-2 text-xs text-ink-2">
                      处理结果：{complaint.resolution}
                    </p>
                  ) : null}
                </div>
                <Badge
                  tone={
                    complaint.status === 'RESOLVED'
                      ? 'success'
                      : complaint.status === 'REJECTED'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {statusLabel[complaint.status]}
                </Badge>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
