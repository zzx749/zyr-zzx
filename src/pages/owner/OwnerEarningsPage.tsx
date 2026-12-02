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
  const commission = Math.round(gross * state.platformRules.commissionRate)
  const net = gross - commission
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
  const available = Math.max(0, net - settled - withdrawn)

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
        <StatCard label="平台佣金" value={formatMoney(commission)} hint={`${state.platformRules.commissionRate * 100}%`} />
        <StatCard label="车主净收益" value={formatMoney(net)} />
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
