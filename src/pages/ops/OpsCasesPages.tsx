import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { formatDateTime } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function OpsComplaintsPage() {
  const { state, currentUser, reviewComplaint } = useAppData()
  const { toast } = useToast()
  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const complaints = state.complaints.filter(
    (item) => (!campusId || item.campusId === campusId),
  )

  const handle = (id: string, status: 'RESOLVED' | 'REJECTED') => {
    const result = reviewComplaint(
      id,
      status,
      status === 'RESOLVED' ? '运营已协调处理，双方确认完成。' : '证据不足，投诉驳回。',
    )
    toast({
      title: result.ok ? '投诉已处理' : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Complaints"
        title="投诉与纠纷"
        description="查看租客与车主证据，受理并记录处理结果。"
        actions={<Badge tone="brand">{complaints.filter((item) => item.status === 'PENDING').length} 待处理</Badge>}
      />
      {complaints.length === 0 ? (
        <EmptyState title="暂无投诉" description="当前校园没有投诉记录。" />
      ) : (
        <div className="space-y-3">
          {complaints.map((complaint) => (
            <article key={complaint.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-ink">{complaint.subject}</h2>
                    <Badge tone={complaint.status === 'PENDING' ? 'warning' : complaint.status === 'RESOLVED' ? 'success' : 'danger'}>
                      {complaint.status === 'PENDING' ? '待处理' : complaint.status === 'RESOLVED' ? '已解决' : complaint.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-6 text-ink-2">{complaint.description}</p>
                  <p className="mt-2 text-[11px] text-ink-3">
                    订单 {complaint.orderId} · {formatDateTime(complaint.createdAt)}
                  </p>
                  {complaint.evidence.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {complaint.evidence.map((photo, index) => (
                        <a
                          key={`${complaint.id}-${index}`}
                          href={photo}
                          target="_blank"
                          rel="noreferrer"
                          className="size-16 overflow-hidden rounded-lg border border-line"
                        >
                          <img
                            src={photo}
                            alt={`投诉证据 ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-ink-3">未上传图片证据</p>
                  )}
                  {complaint.resolution ? (
                    <p className="mt-2 rounded-lg bg-warm-50 px-3 py-2 text-xs text-ink-2">
                      处理结果：{complaint.resolution}
                    </p>
                  ) : null}
                </div>
                {complaint.status === 'PENDING' ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handle(complaint.id, 'RESOLVED')}>解决</Button>
                    <Button size="sm" variant="danger" onClick={() => handle(complaint.id, 'REJECTED')}>驳回</Button>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export function OpsRefundsPage() {
  const { state, currentUser, reviewRefund } = useAppData()
  const { toast } = useToast()
  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const refunds = state.refunds.filter(
    (item) => (!campusId || item.campusId === campusId),
  )

  const handle = (id: string, status: 'APPROVED' | 'REJECTED') => {
    const result = reviewRefund(id, status)
    toast({
      title: result.ok ? '退款状态已更新' : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Refunds"
        title="退款管理"
        description="退款属于财务权限，只有被单独授权的运营人员或管理员可以处理。"
        actions={<Badge tone="warning">{refunds.filter((item) => item.status === 'PENDING').length} 待处理</Badge>}
      />
      {refunds.length === 0 ? (
        <EmptyState title="暂无退款申请" description="当前校园没有退款记录。" />
      ) : (
        <div className="space-y-3">
          {refunds.map((refund) => (
            <article key={refund.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink">退款 {formatMoney(refund.amountCents)}</p>
                    <Badge tone={refund.status === 'PENDING' ? 'warning' : refund.status === 'APPROVED' || refund.status === 'REFUNDED' ? 'success' : 'danger'}>
                      {refund.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-6 text-ink-2">{refund.reason}</p>
                  <p className="mt-2 text-[11px] text-ink-3">
                    订单 {refund.orderId} · {formatDateTime(refund.createdAt)}
                  </p>
                </div>
                {refund.status === 'PENDING' ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handle(refund.id, 'APPROVED')}>通过</Button>
                    <Button size="sm" variant="danger" onClick={() => handle(refund.id, 'REJECTED')}>驳回</Button>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
