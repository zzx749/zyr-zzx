import { PortalPageHeader, StatCard } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminDashboardPage() {
  const { state } = useAppData()
  const users = state.users.filter((user) => user.roles.includes('TENANT') || user.roles.includes('OWNER'))
  const vehicles = state.bikes
  const orders = state.orders
  const completed = orders.filter((order) => order.status === 'COMPLETED')
  const transaction = completed.reduce((sum, order) => sum + order.quote.amountDueCents, 0)
  const commission = completed.reduce(
    (sum, order) =>
      sum +
      (order.commissionCents ??
        Math.round(
          order.quote.amountDueCents *
            (state.campuses.find((campus) => campus.id === order.campusId)
              ?.commissionRate ?? state.platformRules.commissionRate),
        )),
    0,
  )
  const pendingSettlement = state.settlements
    .filter((item) => item.status === 'PENDING')
    .reduce((sum, item) => sum + item.amountCents, 0)
  const pendingReview = state.bikes.filter((bike) => bike.listingStatus === 'PENDING_REVIEW').length
  const pendingUsers = users.filter(
    (user) => user.studentVerification.status === 'PENDING' || user.ownerVerification.status === 'PENDING',
  ).length
  const pendingCases = state.complaints.filter((item) => item.status === 'PENDING').length + state.refunds.filter((item) => item.status === 'PENDING').length

  return (
    <div className="space-y-6">
      <PortalPageHeader
        eyebrow="Platform admin"
        title="平台工作台"
        description="全平台用户、车辆、订单、交易与校园运营概览。"
        actions={
          <>
            <ButtonLink to="/admin/campuses" size="sm" variant="secondary">校园管理</ButtonLink>
            <ButtonLink to="/admin/finance" size="sm">财务概览</ButtonLink>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="平台用户" value={users.length} hint={`${state.campuses.length} 个校园`} />
        <StatCard label="平台车辆" value={vehicles.length} hint={`${vehicles.filter((bike) => bike.listingStatus === 'PUBLISHED').length} 台已发布`} />
        <StatCard label="平台订单" value={orders.length} hint={`${completed.length} 笔已完成`} />
        <StatCard label="交易金额" value={formatMoney(transaction)} hint={`佣金 ${formatMoney(commission)}`} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="text-xs text-ink-3">待审核用户</p>
          <p className="num mt-2 text-2xl font-semibold text-warning">{pendingUsers}</p>
          <ButtonLink to="/admin/users" size="sm" variant="ghost" className="mt-2 px-0">处理认证</ButtonLink>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="text-xs text-ink-3">待审核车辆</p>
          <p className="num mt-2 text-2xl font-semibold text-warning">{pendingReview}</p>
          <ButtonLink to="/admin/vehicles" size="sm" variant="ghost" className="mt-2 px-0">处理审核</ButtonLink>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="text-xs text-ink-3">待处理纠纷 / 退款</p>
          <p className="num mt-2 text-2xl font-semibold text-danger">{pendingCases}</p>
          <ButtonLink to="/admin/disputes" size="sm" variant="ghost" className="mt-2 px-0">查看处理</ButtonLink>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">校园运营对比</h2>
            <Badge tone="outline">{state.campuses.length} 个校园</Badge>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="text-ink-3">
                <tr>
                  <th className="pb-3 font-medium">校园</th>
                  <th className="pb-3 font-medium">用户</th>
                  <th className="pb-3 font-medium">车辆</th>
                  <th className="pb-3 font-medium">订单</th>
                  <th className="pb-3 font-medium">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {state.campuses.map((campus) => {
                  const campusUsers = users.filter((user) => user.campusId === campus.id)
                  const campusVehicles = vehicles.filter((bike) => bike.campusId === campus.id)
                  const campusOrders = orders.filter((order) => order.campusId === campus.id)
                  return (
                    <tr key={campus.id}>
                      <td className="py-3 font-medium text-ink">{campus.name}</td>
                      <td className="py-3 text-ink-2">{campusUsers.length}</td>
                      <td className="py-3 text-ink-2">{campusVehicles.length}</td>
                      <td className="py-3 text-ink-2">{campusOrders.length}</td>
                      <td className="py-3">
                        <Badge tone={campus.status === 'ACTIVE' ? 'success' : 'neutral'}>
                          {campus.status === 'ACTIVE' ? '运营中' : '已停用'}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">财务概览</h2>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">平台佣金收入</dt>
                <dd className="num font-medium text-ink">{formatMoney(commission)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">车主待结算</dt>
                <dd className="num text-ink">{formatMoney(pendingSettlement)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">佣金比例</dt>
                <dd className="text-ink">{state.platformRules.commissionRate * 100}%</dd>
              </div>
            </dl>
            <ButtonLink to="/admin/settlements" size="sm" variant="secondary" className="mt-4">
              结算管理
            </ButtonLink>
          </div>
          <div className="rounded-2xl bg-brand-800 p-5 text-white">
            <p className="text-xs uppercase tracking-[0.16em] text-white/50">Global scope</p>
            <p className="mt-2 text-sm leading-7 text-white/70">
              管理员拥有全平台权限；运营人员只能访问被授权校园；财务权限独立配置。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
