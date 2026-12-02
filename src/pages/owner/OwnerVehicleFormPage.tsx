import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import type { BikeCategory } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

const categories: Array<{ value: BikeCategory; label: string }> = [
  { value: 'CITY', label: '城市通勤' },
  { value: 'FOLDING', label: '轻便折叠' },
  { value: 'LONG_RANGE', label: '长续航' },
  { value: 'RETRO', label: '复古休闲' },
]

export function OwnerVehicleFormPage() {
  const { bikeId } = useParams()
  const { state, currentUser, addOwnerVehicle, updateOwnerVehicle } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const existing = bikeId
    ? state.bikes.find((bike) => bike.id === bikeId && bike.ownerId === currentUser?.id)
    : undefined
  const isEdit = Boolean(bikeId)

  const [name, setName] = useState(existing?.name ?? '')
  const [brand, setBrand] = useState(existing?.brand ?? '')
  const [modelCode, setModelCode] = useState(existing?.modelCode ?? '')
  const [category, setCategory] = useState<BikeCategory>(existing?.category ?? 'CITY')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [rangeKm, setRangeKm] = useState(String(existing?.rangeKm ?? 60))
  const [battery, setBattery] = useState(existing?.batteryCapacity ?? '48V / 20Ah')
  const [topSpeed, setTopSpeed] = useState(String(existing?.topSpeedKmh ?? 25))
  const [daily, setDaily] = useState(String((existing?.pricing.dailyCents ?? 5000) / 100))
  const [weekly, setWeekly] = useState(String((existing?.pricing.weeklyCents ?? 28000) / 100))
  const [monthly, setMonthly] = useState(String((existing?.pricing.monthlyCents ?? 76000) / 100))
  const [deposit, setDeposit] = useState(String((existing?.pricing.depositCents ?? 60000) / 100))
  const [campusId, setCampusId] = useState(existing?.campusId ?? currentUser?.campusId ?? state.campuses[0]?.id ?? '')
  const [error, setError] = useState('')

  if (!currentUser) return null
  if (isEdit && !existing) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-ink-3">
        车辆不存在，或不属于当前车主。
      </div>
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || !modelCode.trim()) {
      setError('请填写车辆名称和型号。')
      return
    }
    const input = {
      name,
      brand: brand || '个人车主',
      modelCode,
      category,
      description,
      rangeKm: Number(rangeKm) || 0,
      batteryCapacity: battery,
      topSpeedKmh: Number(topSpeed) || 25,
      dailyCents: Math.round(Number(daily) * 100),
      weeklyCents: Math.round(Number(weekly) * 100),
      monthlyCents: Math.round(Number(monthly) * 100),
      depositCents: Math.round(Number(deposit) * 100),
      campusId,
    }
    const result = isEdit && existing
      ? updateOwnerVehicle(existing.id, input)
      : addOwnerVehicle(input)

    if (!result.ok) {
      setError(result.message ?? '保存失败')
      return
    }
    toast({ title: isEdit ? '车辆信息已保存' : '车辆草稿已创建', tone: 'success' })
    navigate('/owner/vehicles')
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate('/owner/vehicles')}
        className="inline-flex items-center gap-1 text-xs text-ink-3 hover:text-ink"
      >
        <ArrowLeft size={14} />
        返回我的车辆
      </button>

      <PortalPageHeader
        eyebrow="Vehicle editor"
        title={isEdit ? '编辑车辆' : '添加车辆'}
        description="填写车辆基本信息与出租价格。提交运营审核通过后，车辆才会对租客展示。"
        actions={existing ? <Badge tone="outline">{existing.listingStatus}</Badge> : null}
      />

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="车辆名称" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="品牌" value={brand} onChange={(e) => setBrand(e.target.value)} />
          <Input label="型号" value={modelCode} onChange={(e) => setModelCode(e.target.value)} required />
          <Select
            label="分类"
            value={category}
            onChange={(e) => setCategory(e.target.value as BikeCategory)}
            options={categories}
          />
          <Input label="续航（km）" type="number" value={rangeKm} onChange={(e) => setRangeKm(e.target.value)} />
          <Input label="电池容量" value={battery} onChange={(e) => setBattery(e.target.value)} />
          <Input label="最高设计速度（km/h）" type="number" value={topSpeed} onChange={(e) => setTopSpeed(e.target.value)} />
          <Select
            label="所属校园"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value)}
            options={state.campuses.filter((c) => c.status === 'ACTIVE').map((c) => ({ value: c.id, label: c.name }))}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink" htmlFor="vehicle-description">
            车辆介绍
          </label>
          <textarea
            id="vehicle-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="mt-1.5 w-full rounded-control border border-line bg-white px-3.5 py-3 text-sm outline-none focus:border-brand-500"
            placeholder="说明车辆适合的校园出行场景、随车装备等。"
          />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-ink">出租价格</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-4">
            <Input label="日租（元）" type="number" value={daily} onChange={(e) => setDaily(e.target.value)} />
            <Input label="周租（元）" type="number" value={weekly} onChange={(e) => setWeekly(e.target.value)} />
            <Input label="月租（元）" type="number" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
            <Input label="押金（元）" type="number" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
          </div>
        </div>

        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <div className="flex justify-end">
          <Button type="submit" iconLeft={<Save size={15} />}>
            {isEdit ? '保存车辆' : '创建车辆草稿'}
          </Button>
        </div>
      </form>
    </div>
  )
}
