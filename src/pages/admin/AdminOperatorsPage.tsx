import { useState } from 'react'
import { Plus, Users } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'

const permissionOptions = [
  { key: 'users', label: '用户审核' },
  { key: 'vehicles', label: '车辆审核' },
  { key: 'orders', label: '订单管理' },
  { key: 'complaints', label: '投诉处理' },
  { key: 'refunds', label: '退款与财务' },
  { key: 'announcements', label: '消息发布' },
  { key: 'settlements', label: '结算管理' },
]

export function AdminOperatorsPage() {
  const { state, addOperator } = useAppData()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [campusId, setCampusId] = useState(state.campuses[0]?.id ?? '')
  const [permissions, setPermissions] = useState<string[]>(['users', 'vehicles'])
  const [submitting, setSubmitting] = useState(false)
  const operators = state.users.filter((user) => user.roles.includes('OPERATOR') || user.roles.includes('ADMIN'))

  const togglePermission = (key: string) => {
    setPermissions((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    )
  }

  const handleAdd = async () => {
    setSubmitting(true)
    const result = await addOperator({ name, phone, campusId, permissions })
    setSubmitting(false)
    if (!result.ok) {
      toast({ title: '添加失败', description: result.message, tone: 'error' })
      return
    }
    setOpen(false)
    setName('')
    setPhone('')
    toast({ title: '运营人员已添加', description: '初始密码为 operator123', tone: 'success' })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Staff"
        title="运营人员管理"
        description="分配校园范围与运营权限。财务权限独立配置，不会随订单权限自动授予。"
        actions={
          <Button size="sm" onClick={() => setOpen(true)} iconLeft={<Plus size={15} />}>
            添加运营人员
          </Button>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="hidden grid-cols-[1.1fr_1fr_1.4fr_0.6fr] gap-4 border-b border-line bg-warm-50 px-5 py-3 text-[11px] font-medium text-ink-3 lg:grid">
          <span>人员</span>
          <span>校园</span>
          <span>权限</span>
          <span>角色</span>
        </div>
        {operators.map((operator) => (
          <div key={operator.id} className="grid gap-4 border-b border-line px-5 py-4 last:border-0 lg:grid-cols-[1.1fr_1fr_1.4fr_0.6fr] lg:items-center">
            <div>
              <p className="text-sm font-medium text-ink">{operator.name}</p>
              <p className="mt-0.5 text-xs text-ink-3">{operator.phone}</p>
            </div>
            <p className="text-xs text-ink-2">
              {state.campuses.find((campus) => campus.id === operator.campusId)?.name ?? '全平台'}
            </p>
            <div className="flex flex-wrap gap-1">
              {operator.roles.includes('ADMIN') ? (
                <Badge tone="brand">全部权限</Badge>
              ) : operator.permissions.length ? (
                operator.permissions.map((permission) => (
                  <Badge key={permission} tone="outline">{permission}</Badge>
                ))
              ) : (
                <span className="text-xs text-ink-3">无运营权限</span>
              )}
            </div>
            <Badge tone="neutral">{operator.roles.join(' / ')}</Badge>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="添加运营人员"
        description="新运营人员默认密码为 operator123，登录后可修改。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>取消</Button>
            <Button onClick={handleAdd} loading={submitting}>创建账号</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="姓名" value={name} onChange={(event) => setName(event.target.value)} />
          <Input label="手机号" value={phone} onChange={(event) => setPhone(event.target.value)} />
          <Select
            label="授权校园"
            value={campusId}
            onChange={(event) => setCampusId(event.target.value)}
            options={state.campuses.filter((campus) => campus.status === 'ACTIVE').map((campus) => ({
              value: campus.id,
              label: campus.name,
            }))}
          />
          <div>
            <p className="text-sm font-medium text-ink">运营权限</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {permissionOptions.map((option) => (
                <label key={option.key} className="flex items-center gap-2 rounded-lg bg-warm-50 px-3 py-2 text-xs text-ink-2">
                  <input
                    type="checkbox"
                    checked={permissions.includes(option.key)}
                    onChange={() => togglePermission(option.key)}
                    className="size-4 accent-brand-600"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-ink-3">
            <Users size={13} />
            财务权限需要单独勾选，普通订单权限不会自动包含退款与结算。
          </p>
        </div>
      </Modal>
    </div>
  )
}
