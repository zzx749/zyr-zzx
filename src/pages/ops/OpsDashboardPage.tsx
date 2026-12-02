import { PortalPageHeader, StatCard } from '@/components/portal/PortalPageHeader'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function OpsDashboardPage() {
  const { state, currentUser } = useAppData()
  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const users = state.users.filter(
    (user) =>
      user.roles.includes('TENANT') &&
      (!campusId || user.campusId === campusId) &&
      user.roles.some((role) => role === 'TENANT' || role === 'OWNER'),
  )
  const vehicles = state.bikes.filter((bike) => !campusId || bike.campusId === campusId)
  const orders = state.orders.filter((order) => !campusId || order.campusId === campusId)
  const pendingUsers = users.filter(
    (user) =>
      user.studentVerification.status === 'PENDING' ||
      user.ownerVerification.status === 'PENDING',
  )
  const pendingVehicles = vehicles.filter(
    (bike) => bike.listingStatus === 'PENDING_REVIEW',
  )
  const pendingOrders = orders.filter((order) =>
    ['PENDING_CONFIRMATION', 'PENDING_PAYMENT', 'AWAITING_PICKUP', 'RETURN_REQUESTED'].includes(order.status),
  )
  const pendingComplaints = state.complaints.filter(
    (item) => (!campusId || item.campusId === campusId) && item.status === 'PENDING',
  )
  const pendingRefunds = state.refunds.filter(
    (item) => (!campusId || item.campusId === campusId) && item.status === 'PENDING',
  )
  const campus = state.campuses.find((item) => item.id === currentUser.campusId)

  return (
    <div className="space-y-6">
      <PortalPageHeader
        eyebrow="Campus operations"
        title={`运营工作台 · ${campus?.name ?? '全平台'}`}
        description="仅展示当前运营人员被授权校园的数据。审核、订单与纠纷都按校园范围隔离。"
        actions={
          <>
            <ButtonLink to="/ops/users" size="sm" variant="secondary">
              用户审核
            </ButtonLink>
            <ButtonLink to="/ops/vehicles" size="sm">
              车辆审核
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="本校用户" value={users.length} hint="租客与车主" />
        <StatCard label="本校车辆" value={vehicles.length} hint={`${vehicles.filter((bike) => bike.listingStatus === 'PUBLISHED').length} 台已发布`} />
        <StatCard label="本校订单" value={orders.length} hint={`${orders.filter((order) => order.status === 'COMPLETED').length} 笔已完成`} />
        <StatCard label="待审核事项" value={pendingUsers.length + pendingVehicles.length} hint="用户认证 + 车辆资料" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">近期订单</h2>
            <ButtonLink to="/ops/orders" size="sm" variant="ghost">查看全部</ButtonLink>
          </div>
          <div className="mt-4 divide-y divide-line">
            {orders.slice(0, 5).map((order) => {
              const bike = state.bikes.find((item) => item.id === order.bikeModelId)
              const user = state.users.find((item) => item.id === order.userId)
              return (
                <div key={order.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-medium text-ink">{bike?.name} · {user?.name}</p>
                    <p className="mt-0.5 text-ink-3">{formatDateRange(order.startDate, order.endDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-ink">{formatMoney(order.quote.amountDueCents)}</p>
                    <OrderStatusBadge status={order.status} />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">待处理</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-2">用户认证</span>
                <Badge tone={pendingUsers.length ? 'warning' : 'success'}>{pendingUsers.length}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-2">车辆审核</span>
                <Badge tone={pendingVehicles.length ? 'warning' : 'success'}>{pendingVehicles.length}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-2">订单处理</span>
                <Badge tone={pendingOrders.length ? 'warning' : 'success'}>{pendingOrders.length}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-2">投诉</span>
                <Badge tone={pendingComplaints.length ? 'danger' : 'success'}>{pendingComplaints.length}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-2">退款</span>
                <Badge tone={pendingRefunds.length ? 'danger' : 'success'}>{pendingRefunds.length}</Badge>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-brand-800 p-5 text-white">
            <p className="text-xs uppercase tracking-[0.16em] text-white/50">Operations scope</p>
            <p className="mt-2 text-sm leading-7 text-white/70">
              当前账号只能处理 {campus?.name ?? '全平台'} 的用户、车辆、订单与投诉。
              财务权限由平台管理员单独分配。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
