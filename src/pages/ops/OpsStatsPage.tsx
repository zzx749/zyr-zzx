import { PortalPageHeader, StatCard } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function OpsStatsPage() {
  const { state, currentUser, hasPermission } = useAppData()
  if (!currentUser) return null
  const canViewFinance =
    currentUser.roles.includes('ADMIN') || hasPermission('refunds')
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const orders = state.orders.filter((order) => !campusId || order.campusId === campusId)
  const vehicles = state.bikes.filter((bike) => !campusId || bike.campusId === campusId)
  const completed = orders.filter((order) => order.status === 'COMPLETED')
  const revenue = completed.reduce((sum, order) => sum + order.quote.amountDueCents, 0)
  const completionRate = orders.length ? Math.round((completed.length / orders.length) * 100) : 0
  const published = vehicles.filter((bike) => bike.listingStatus === 'PUBLISHED').length
  const utilization = vehicles.length ? Math.round((published / vehicles.length) * 100) : 0

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Campus analytics"
        title="校园运营统计"
        description="统计当前授权校园的租赁次数、完成率与车辆出租情况。财务金额仅对具备独立财务权限的运营人员展示。"
        actions={<Badge tone="outline">{state.campuses.find((c) => c.id === currentUser.campusId)?.name}</Badge>}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="租赁次数" value={orders.length} />
        <StatCard label="完成订单" value={completed.length} hint={`完成率 ${completionRate}%`} />
        {canViewFinance ? (
          <StatCard label="已完成交易金额" value={formatMoney(revenue)} hint="需财务权限" />
        ) : (
          <StatCard label="已发布车源" value={published} hint="本校个人车源" />
        )}
        <StatCard label="车辆出租率" value={`${utilization}%`} hint={`${published}/${vehicles.length} 已发布`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">订单状态分布</h2>
          <div className="mt-4 space-y-3">
            {[
              ['待确认', orders.filter((o) => o.status === 'PENDING_CONFIRMATION').length],
              ['待支付', orders.filter((o) => o.status === 'PENDING_PAYMENT').length],
              ['待取车', orders.filter((o) => o.status === 'AWAITING_PICKUP').length],
              ['租赁中', orders.filter((o) => o.status === 'IN_USE').length],
              ['待还车', orders.filter((o) => o.status === 'RETURN_REQUESTED').length],
              ['已完成', completed.length],
              ['已取消', orders.filter((o) => o.status === 'CANCELLED').length],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center gap-3 text-xs">
                <span className="w-14 text-ink-3">{label}</span>
                <div className="h-2 flex-1 rounded-full bg-warm-100">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${orders.length ? (Number(value) / orders.length) * 100 : 0}%` }}
                  />
                </div>
                <span className="num w-6 text-right text-ink">{value}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">校园运营提示</h2>
          <ul className="mt-4 space-y-3 text-sm leading-7 text-ink-2">
            <li>· 待审核车辆与用户会直接影响租客可预约的车辆数量。</li>
            <li>· 订单完成率与车辆出租率用于衡量校园运营健康度。</li>
            <li>· 财务数据与退款处理需要独立财务权限。</li>
          </ul>
        </section>
      </div>
    </div>
  )
}
