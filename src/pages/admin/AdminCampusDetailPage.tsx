import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PortalPageHeader, StatCard } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange } from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminCampusDetailPage() {
  const { campusId } = useParams()
  const { state, updateCampusCommissionRate } = useAppData()
  const { toast } = useToast()
  const campus = state.campuses.find((item) => item.id === campusId)
  const [rate, setRate] = useState(
    campus ? String(campus.commissionRate * 100) : '10',
  )

  if (!campus) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-ink-3">
        校园不存在。
      </div>
    )
  }

  const users = state.users.filter((user) => user.campusId === campus.id)
  const vehicles = state.bikes.filter((bike) => bike.campusId === campus.id)
  const orders = state.orders.filter((order) => order.campusId === campus.id)
  const revenue = orders
    .filter((order) => order.status === 'COMPLETED')
    .reduce((sum, order) => sum + order.quote.amountDueCents, 0)

  const handleSaveRate = () => {
    const result = updateCampusCommissionRate(
      campus.id,
      Number(rate) / 100,
    )
    toast({
      title: result.ok ? '校园佣金比例已更新' : '更新失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Campus detail"
        title={campus.name}
        description={`${campus.city} · ${campus.address} · 佣金 ${campus.commissionRate * 100}%`}
        actions={
          <>
            <Badge tone={campus.status === 'ACTIVE' ? 'success' : 'neutral'}>
              {campus.status === 'ACTIVE' ? '运营中' : '已停用'}
            </Badge>
            <Link to="/admin/campuses" className="text-xs font-medium text-brand-700 hover:underline">
              返回校园管理
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="用户" value={users.length} />
        <StatCard label="车辆" value={vehicles.length} hint={`${vehicles.filter((bike) => bike.listingStatus === 'PUBLISHED').length} 已发布`} />
        <StatCard label="订单" value={orders.length} />
        <StatCard label="已完成交易" value={formatMoney(revenue)} />
      </div>

      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-sm font-semibold text-ink">校园佣金比例</h2>
        <p className="mt-1 text-xs leading-5 text-ink-3">
          新完成的订单将按此比例计算平台佣金；已完成订单的佣金在完成时冻结，不受后续调整影响。
        </p>
        <div className="mt-4 flex max-w-md items-end gap-3">
          <Input
            label="佣金比例（%）"
            type="number"
            step="0.5"
            min="0"
            max="100"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            containerClassName="flex-1"
          />
          <Button onClick={handleSaveRate}>保存比例</Button>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">校园运营人员</h2>
          <div className="mt-3 divide-y divide-line">
            {state.users.filter((user) => user.campusId === campus.id && user.roles.includes('OPERATOR')).map((user) => (
              <div key={user.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div><p className="font-medium text-ink">{user.name}</p><p className="mt-0.5 text-ink-3">{user.phone}</p></div>
                <Badge tone="outline">{user.permissions.length} 项权限</Badge>
              </div>
            ))}
            {state.users.filter((user) => user.campusId === campus.id && user.roles.includes('OPERATOR')).length === 0 ? (
              <p className="py-4 text-xs text-ink-3">暂无运营人员</p>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">最近订单</h2>
          <div className="mt-3 divide-y divide-line">
            {orders.slice(0, 5).map((order) => {
              const bike = state.bikes.find((item) => item.id === order.bikeModelId)
              return (
                <div key={order.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div><p className="font-medium text-ink">{bike?.name}</p><p className="mt-0.5 text-ink-3">{formatDateRange(order.startDate, order.endDate)}</p></div>
                  <p className="num text-ink">{formatMoney(order.quote.amountDueCents)}</p>
                </div>
              )
            })}
            {orders.length === 0 ? <p className="py-4 text-xs text-ink-3">暂无订单</p> : null}
          </div>
        </section>
      </div>
    </div>
  )
}
