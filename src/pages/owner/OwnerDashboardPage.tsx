import { Link } from 'react-router-dom'
import { ArrowRight, Bike, ClipboardList, Wallet } from 'lucide-react'
import { PortalPageHeader, StatCard } from '@/components/portal/PortalPageHeader'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function OwnerDashboardPage() {
  const { state, currentUser } = useAppData()
  if (!currentUser) return null

  const vehicles = state.bikes.filter((bike) => bike.ownerId === currentUser.id)
  const orders = state.orders.filter((order) => order.ownerId === currentUser.id)
  const activeOrders = orders.filter((order) =>
    [
      'PENDING_OWNER_ACCEPTANCE',
      'PENDING_PAYMENT',
      'PENDING_CONFIRMATION',
      'AWAITING_PICKUP',
      'IN_USE',
      'RETURN_REQUESTED',
    ].includes(order.status),
  )
  const completed = orders.filter((order) => order.status === 'COMPLETED')
  const gross = completed.reduce((sum, order) => sum + order.quote.amountDueCents, 0)
  const commission = completed.reduce(
    (sum, order) =>
      sum +
      (order.commissionCents ??
        Math.round(order.quote.amountDueCents * state.platformRules.commissionRate)),
    0,
  )
  const net = completed.reduce(
    (sum, order) =>
      sum +
      (order.ownerReceivableCents ??
        Math.round(
          order.quote.amountDueCents *
            (1 - state.platformRules.commissionRate),
        )),
    0,
  )
  const pendingSettlement = state.settlements
    .filter((item) => item.ownerId === currentUser.id && item.status === 'PENDING')
    .reduce((sum, item) => sum + item.amountCents, 0)
  const verification = currentUser.ownerVerification

  return (
    <div className="space-y-6">
      <PortalPageHeader
        eyebrow="Owner center"
        title={`车主工作台 · ${currentUser.name}`}
        description="管理车辆、出租订单、交接与收益。平台佣金与结算状态独立展示。"
        actions={
          <>
            <ButtonLink to="/owner/vehicles/new" size="sm" variant="secondary">
              添加车辆
            </ButtonLink>
            <ButtonLink to="/owner/orders" size="sm">
              处理订单
            </ButtonLink>
          </>
        }
      />

      {verification.status !== 'APPROVED' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <p className="text-sm text-warning">
            你的车主认证尚未完成，发布车辆前需要先通过运营审核。
          </p>
          <ButtonLink to="/owner/verification" size="sm" variant="secondary">
            去认证
          </ButtonLink>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="车辆总数" value={vehicles.length} hint="包含草稿与审核中" />
        <StatCard
          label="已发布车辆"
          value={vehicles.filter((bike) => bike.listingStatus === 'PUBLISHED').length}
          hint="租客可浏览"
        />
        <StatCard label="待处理订单" value={activeOrders.length} hint="确认、交接、还车" />
        <StatCard label="累计净收益" value={formatMoney(net)} hint="扣除平台佣金" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">最新订单</h2>
            <Link to="/owner/orders" className="text-xs font-medium text-brand-700 hover:underline">
              查看全部
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {orders.slice(0, 4).map((order) => {
              const bike = state.bikes.find((item) => item.id === order.bikeModelId)
              return (
                <div key={order.id} className="flex items-center justify-between gap-3 rounded-xl bg-warm-50 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{bike?.name}</p>
                    <p className="mt-0.5 text-xs text-ink-3">
                      {formatDateRange(order.startDate, order.endDate)} · {formatMoney(order.quote.amountDueCents)}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>
              )
            })}
            {orders.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-5 text-center text-xs text-ink-3">
                还没有出租订单。发布车辆后，租客的预约会出现在这里。
              </p>
            ) : null}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink">收益概览</h2>
              <Wallet size={17} className="text-brand-600" />
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">累计订单金额</dt>
                <dd className="num font-medium text-ink">{formatMoney(gross)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">平台佣金</dt>
                <dd className="num text-ink">{formatMoney(commission)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">待结算</dt>
                <dd className="num text-ink">{formatMoney(pendingSettlement)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line pt-2">
                <dt className="text-ink-3">车主净收益</dt>
                <dd className="num text-lg font-semibold text-brand-700">{formatMoney(net)}</dd>
              </div>
            </dl>
            <ButtonLink to="/owner/earnings" size="sm" variant="secondary" className="mt-4">
              查看收益明细
            </ButtonLink>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link to="/owner/vehicles" className="rounded-2xl border border-line bg-white p-4 hover:border-brand-200">
              <Bike size={18} className="text-brand-600" />
              <p className="mt-3 text-sm font-medium text-ink">我的车辆</p>
              <p className="mt-1 text-xs text-ink-3">{vehicles.length} 台</p>
            </Link>
            <Link to="/owner/orders" className="rounded-2xl border border-line bg-white p-4 hover:border-brand-200">
              <ClipboardList size={18} className="text-brand-600" />
              <p className="mt-3 text-sm font-medium text-ink">租赁订单</p>
              <p className="mt-1 text-xs text-ink-3">{activeOrders.length} 待处理</p>
            </Link>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4">
        <div className="flex items-center gap-2">
          <Badge tone="brand">当前身份</Badge>
          <p className="text-sm text-ink-2">车主端 · 全部数据仅限本人车辆与订单</p>
        </div>
        <Link to="/owner/verification" className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
          认证与身份
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  )
}
