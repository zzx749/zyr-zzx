import { useState } from 'react'
import { Wallet } from 'lucide-react'
import { PortalPageHeader, StatCard } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function OwnerEarningsPage() {
  const { state, currentUser, requestWithdrawal } = useAppData()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')

  if (!currentUser) return null

  const completed = state.orders.filter(
    (order) => order.ownerId === currentUser.id && order.status === 'COMPLETED',
  )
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
  const settled = state.settlements
    .filter((item) => item.ownerId === currentUser.id && item.status === 'SETTLED')
    .reduce((sum, item) => sum + item.amountCents, 0)
  const pending = state.settlements
    .filter((item) => item.ownerId === currentUser.id && item.status === 'PENDING')
    .reduce((sum, item) => sum + item.amountCents, 0)
  const withdrawals = state.withdrawals.filter((item) => item.ownerId === currentUser.id)
  const withdrawn = withdrawals
    .filter((item) => item.status !== 'REJECTED')
    .reduce((sum, item) => sum + item.amountCents, 0)
  const available = Math.max(0, settled - withdrawn)

  const handleWithdraw = () => {
    const cents = Math.round(Number(amount) * 100)
    const result = requestWithdrawal(cents)
    if (!result.ok) {
      toast({ title: '申请失败', description: result.message, tone: 'error' })
      return
    }
    setOpen(false)
    setAmount('')
    toast({ title: '提现申请已提交', tone: 'success' })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Earnings"
        title="收益与提现"
        description="平台按规则收取佣金，车主净收益与结算、提现记录分开展示。"
        actions={
          <Button size="sm" onClick={() => setOpen(true)} iconLeft={<Wallet size={15} />}>
            申请提现
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="累计订单金额" value={formatMoney(gross)} />
        <StatCard label="平台佣金" value={formatMoney(commission)} hint="按订单完成时冻结的比例" />
        <StatCard label="车主应收" value={formatMoney(net)} hint={`已结算 ${formatMoney(settled)}`} />
        <StatCard label="可提现金额" value={formatMoney(available)} hint={`待结算 ${formatMoney(pending)}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">结算记录</h2>
          <div className="mt-3 divide-y divide-line">
            {state.settlements.filter((item) => item.ownerId === currentUser.id).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="font-medium text-ink">{item.period} 结算</p>
                  <p className="mt-0.5 text-ink-3">佣金 {formatMoney(item.commissionCents)}</p>
                </div>
                <div className="text-right">
                  <p className="num text-ink">{formatMoney(item.amountCents)}</p>
                  <Badge tone={item.status === 'SETTLED' ? 'success' : 'warning'}>
                    {item.status === 'SETTLED' ? '已结算' : '待结算'}
                  </Badge>
                </div>
              </div>
            ))}
            {state.settlements.filter((item) => item.ownerId === currentUser.id).length === 0 ? (
              <p className="py-5 text-center text-xs text-ink-3">暂无结算记录</p>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">提现记录</h2>
          <div className="mt-3 divide-y divide-line">
            {withdrawals.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="num font-medium text-ink">{formatMoney(item.amountCents)}</p>
                  <p className="mt-0.5 text-ink-3">
                    {new Date(item.requestedAt).toLocaleDateString('zh-CN')}
                  </p>
                </div>
                <Badge
                  tone={
                    item.status === 'PAID'
                      ? 'success'
                      : item.status === 'REJECTED'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {item.status === 'PAID' ? '已打款' : item.status === 'REJECTED' ? '已拒绝' : item.status === 'APPROVED' ? '已批准' : '待处理'}
                </Badge>
              </div>
            ))}
            {withdrawals.length === 0 ? (
              <p className="py-5 text-center text-xs text-ink-3">暂无提现记录</p>
            ) : null}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-sm font-semibold text-ink">订单佣金明细</h2>
        <div className="mt-3 divide-y divide-line">
          {completed.map((order) => {
            const bike = state.bikes.find((item) => item.id === order.bikeModelId)
            const orderCommission =
              order.commissionCents ??
              Math.round(
                order.quote.amountDueCents * state.platformRules.commissionRate,
              )
            const orderNet =
              order.ownerReceivableCents ??
              order.quote.amountDueCents - orderCommission
            return (
              <div
                key={order.id}
                className="flex flex-col gap-2 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-ink">{bike?.name}</p>
                  <p className="num mt-0.5 text-ink-3">
                    {order.orderNo} · {order.startDate} 至 {order.endDate}
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1 sm:text-right">
                  <span className="text-ink-3">
                    订单金额 {formatMoney(order.quote.amountDueCents)}
                  </span>
                  <span className="text-ink-3">
                    佣金 {formatMoney(orderCommission)}
                  </span>
                  <span className="num font-medium text-brand-700">
                    应收 {formatMoney(orderNet)}
                  </span>
                </div>
              </div>
            )
          })}
          {completed.length === 0 ? (
            <p className="py-5 text-center text-xs text-ink-3">暂无已完成订单</p>
          ) : null}
        </div>
      </section>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="申请提现"
        description="演示环境仅生成本地提现记录，不产生真实资金流水。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>取消</Button>
            <Button onClick={handleWithdraw}>提交申请</Button>
          </>
        }
      >
        <Input
          label="提现金额（元）"
          type="number"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          hint={`当前可提现 ${formatMoney(available)}`}
          placeholder="请输入提现金额"
        />
      </Modal>
    </div>
  )
}
