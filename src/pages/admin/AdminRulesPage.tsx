import { useState } from 'react'
import { Save } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import type { PlatformRules } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminRulesPage() {
  const { state, updatePlatformRules } = useAppData()
  const { toast } = useToast()
  const [rules, setRules] = useState<PlatformRules>(state.platformRules)

  const update = <K extends keyof PlatformRules>(key: K, value: PlatformRules[K]) => {
    setRules((current) => ({ ...current, [key]: value }))
  }

  const handleSave = () => {
    const rate = Number(rules.commissionRate)
    if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
      toast({
        title: '佣金比例无效',
        description: '请填写 0 到 1 之间的比例，例如 0.1 表示 10%。',
        tone: 'error',
      })
      return
    }
    const result = updatePlatformRules({
      ...rules,
      commissionRate: rate,
    })
    toast({
      title: result.ok ? '平台规则已保存' : '保存失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Platform rules"
        title="平台规则设置"
        description="配置佣金、取消、退款、押金、车辆发布与认证规则。修改会写入操作日志。"
        actions={<Button size="sm" onClick={handleSave} iconLeft={<Save size={15} />}>保存规则</Button>}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">交易与佣金</h2>
          <div className="mt-4">
            <Input
              label="平台佣金比例（0–1）"
              type="number"
              step="0.01"
              value={String(rules.commissionRate)}
              onChange={(event) => update('commissionRate', Number(event.target.value))}
              hint="例如 0.1 表示 10%"
            />
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">用户与车辆</h2>
          <div className="mt-4 space-y-3">
            <TextRule label="车辆发布规则" value={rules.vehiclePublishRule} onChange={(value) => update('vehiclePublishRule', value)} />
            <TextRule label="用户认证规则" value={rules.userVerificationRule} onChange={(value) => update('userVerificationRule', value)} />
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-ink">取消、押金与退款</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <TextRule label="取消规则" value={rules.cancellationBeforePickup} onChange={(value) => update('cancellationBeforePickup', value)} />
            <TextRule label="押金规则" value={rules.depositRule} onChange={(value) => update('depositRule', value)} />
            <TextRule label="退款规则" value={rules.refundRule} onChange={(value) => update('refundRule', value)} />
          </div>
        </section>
      </div>
    </div>
  )
}

function TextRule({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-ink">{label}</label>
      <textarea
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
      />
    </div>
  )
}
