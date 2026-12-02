import { BadgeDollarSign, Landmark, Wallet } from 'lucide-react'
import { PortalPageHeader, StatCard } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminFinancePage() {
  const { state, settleSettlement, reviewWithdrawal } = useAppData()
  const { toast } = useToast()
  const completed = state.orders.filter((order) => order.status === 'COMPLETED')
  const transaction = completed.reduce((sum, order) => sum + order.quote.amountDueCents, 0)
  const commission = Math.round(transaction * state.platformRules.commissionRate)
  const pendingSettlement = state.settlements
    .filter((item) => item.status === 'PENDING')
    .reduce((sum, item) => sum + item.amountCents, 0)
  const pendingWithdrawals = state.withdrawals
    .filter((item) => item.status === 'PENDING')
    .reduce((sum, item) => sum + item.amountCents, 0)

  const handleSettle = (id: string) => {
    const result = settleSettlement(id)
    toast({
      title: result.ok ? '结算已完成' : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handleWithdrawal = (id: string, status: 'APPROVED' | 'REJECTED') => {
    const result = reviewWithdrawal(id, status)
    toast({
      title: result.ok ? '提现状态已更新' : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Finance"
        title="佣金与财务管理"
        description="平台佣金、车主待结算、提现与财务流水。财务操作独立于普通运营权限。"
        actions={<Badge tone="brand" icon={<BadgeDollarSign size={12} />}>佣金 {(state.platformRules.commissionRate * 100).toFixed(0)}%</Badge>}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="已完成交易" value={formatMoney(transaction)} hint={`${completed.length} 笔订单`} />
        <StatCard label="平台佣金" value={formatMoney(commission)} />
        <StatCard label="待结算" value={formatMoney(pendingSettlement)} />
        <StatCard label="待处理提现" value={formatMoney(pendingWithdrawals)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center gap-2">
            <Landmark size={16} className="text-brand-600" />
            <h2 className="text-sm font-semibold text-ink">车主结算</h2>
          </div>
          <div className="mt-4 divide-y divide-line">
            {state.settlements.map((item) => {
              const owner = state.users.find((user) => user.id === item.ownerId)
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-medium text-ink">{owner?.name} · {item.period}</p>
                    <p className="mt-0.5 text-ink-3">佣金 {formatMoney(item.commissionCents)}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-ink">{formatMoney(item.amountCents)}</p>
                    {item.status === 'PENDING' ? (
                      <Button size="sm" variant="secondary" className="mt-1" onClick={() => handleSettle(item.id)}>
                        确认结算
                      </Button>
                    ) : (
                      <Badge tone="success">已结算</Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center gap-2">
            <Wallet size={16} className="text-brand-600" />
            <h2 className="text-sm font-semibold text-ink">提现处理</h2>
          </div>
          <div className="mt-4 divide-y divide-line">
            {state.withdrawals.map((item) => {
              const owner = state.users.find((user) => user.id === item.ownerId)
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-medium text-ink">{owner?.name}</p>
                    <p className="mt-0.5 text-ink-3">{new Date(item.requestedAt).toLocaleDateString('zh-CN')}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-ink">{formatMoney(item.amountCents)}</p>
                    {item.status === 'PENDING' ? (
                      <div className="mt-1 flex gap-1">
                        <Button size="sm" onClick={() => handleWithdrawal(item.id, 'APPROVED')}>通过</Button>
                        <Button size="sm" variant="danger" onClick={() => handleWithdrawal(item.id, 'REJECTED')}>拒绝</Button>
                      </div>
                    ) : (
                      <Badge tone={item.status === 'PAID' ? 'success' : item.status === 'REJECTED' ? 'danger' : 'warning'}>
                        {item.status}
                      </Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-sm font-semibold text-ink">财务规则</h2>
        <div className="mt-3 grid gap-3 text-xs text-ink-2 sm:grid-cols-3">
          <p>平台佣金：{state.platformRules.commissionRate * 100}%</p>
          <p>退款规则：{state.platformRules.refundRule}</p>
          <p>押金规则：{state.platformRules.depositRule}</p>
        </div>
      </div>
    </div>
  )
}
