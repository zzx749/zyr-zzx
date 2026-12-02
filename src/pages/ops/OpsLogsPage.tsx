import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { formatDateTime } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'

export function OpsLogsPage() {
  const { state, currentUser } = useAppData()
  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const logs = state.auditLogs.filter((log) => !campusId || !log.campusId || log.campusId === campusId)

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Audit logs"
        title="操作日志"
        description="记录审核、订单处理、投诉处理等关键操作。日志只读，不能在前端修改。"
        actions={<Badge tone="outline">{logs.length} 条记录</Badge>}
      />
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        {logs.map((log) => (
          <div key={log.id} className="flex flex-col gap-2 border-b border-line px-5 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{log.action}</p>
              <p className="mt-1 text-xs text-ink-3">{log.detail}</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-ink-2">{log.actorName}</p>
              <p className="mt-0.5 text-[11px] text-ink-3">{formatDateTime(log.createdAt)}</p>
            </div>
          </div>
        ))}
        {logs.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-3">暂无日志</p>
        ) : null}
      </div>
    </div>
  )
}
