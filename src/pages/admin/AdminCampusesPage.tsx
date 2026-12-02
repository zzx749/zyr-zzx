import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Plus } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminCampusesPage() {
  const { state, addCampus, toggleCampusStatus } = useAppData()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [city, setCity] = useState('上海')
  const [address, setAddress] = useState('')
  const [rate, setRate] = useState('10')

  const handleAdd = () => {
    if (!name.trim() || !shortName.trim()) {
      toast({ title: '请填写校园名称和简称', tone: 'error' })
      return
    }
    const result = addCampus({
      name: name.trim(),
      shortName: shortName.trim(),
      city,
      address,
      status: 'ACTIVE',
      commissionRate: Number(rate) / 100,
    })
    if (!result.ok) {
      toast({ title: '添加失败', description: result.message, tone: 'error' })
      return
    }
    setOpen(false)
    setName('')
    setShortName('')
    setAddress('')
    toast({ title: '校园已添加', tone: 'success' })
  }

  const handleToggle = (id: string, status: string) => {
    const result = toggleCampusStatus(id)
    toast({
      title: result.ok ? (status === 'ACTIVE' ? '校园已停用' : '校园已启用') : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Campuses"
        title="校园管理"
        description="管理平台校园、佣金比例与运营状态。停用校园后，运营端将不再展示其业务数据。"
        actions={
          <Button size="sm" onClick={() => setOpen(true)} iconLeft={<Plus size={15} />}>
            添加校园
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {state.campuses.map((campus) => {
          const users = state.users.filter((user) => user.campusId === campus.id)
          const vehicles = state.bikes.filter((bike) => bike.campusId === campus.id)
          const orders = state.orders.filter((order) => order.campusId === campus.id)
          return (
            <article key={campus.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Building2 size={17} />
                </span>
                <Badge tone={campus.status === 'ACTIVE' ? 'success' : 'neutral'}>
                  {campus.status === 'ACTIVE' ? '运营中' : '已停用'}
                </Badge>
              </div>
              <h2 className="mt-4 text-base font-semibold text-ink">
                <Link to={`/admin/campuses/${campus.id}`} className="hover:text-brand-700">{campus.name}</Link>
              </h2>
              <p className="mt-1 text-xs text-ink-3">{campus.city} · {campus.address}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-warm-50 p-3 text-center text-xs">
                <div><p className="text-ink-3">用户</p><p className="num mt-1 font-medium text-ink">{users.length}</p></div>
                <div><p className="text-ink-3">车辆</p><p className="num mt-1 font-medium text-ink">{vehicles.length}</p></div>
                <div><p className="text-ink-3">订单</p><p className="num mt-1 font-medium text-ink">{orders.length}</p></div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                <span className="text-ink-3">佣金比例 {campus.commissionRate * 100}%</span>
                <Button
                  size="sm"
                  variant={campus.status === 'ACTIVE' ? 'danger' : 'secondary'}
                  onClick={() => handleToggle(campus.id, campus.status)}
                >
                  {campus.status === 'ACTIVE' ? '停用' : '启用'}
                </Button>
              </div>
            </article>
          )
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="添加校园"
        description="校园创建后，运营人员与车主可以选择该校园。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>取消</Button>
            <Button onClick={handleAdd}>创建校园</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="校园名称" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="简称" value={shortName} onChange={(e) => setShortName(e.target.value)} />
          <Input label="城市" value={city} onChange={(e) => setCity(e.target.value)} />
          <Input label="佣金比例（%）" type="number" value={rate} onChange={(e) => setRate(e.target.value)} />
          <Input label="地址" value={address} onChange={(e) => setAddress(e.target.value)} containerClassName="sm:col-span-2" />
        </div>
      </Modal>
    </div>
  )
}
