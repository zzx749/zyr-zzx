import { useState } from 'react'
import { Bike, Search } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { formatMoney } from '@/domain/money'
import type { BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

const listingLabel: Record<BikeModel['listingStatus'], string> = {
  DRAFT: '草稿',
  PENDING_REVIEW: '待审核',
  PUBLISHED: '已发布',
  REJECTED: '已驳回',
  UNPUBLISHED: '已下架',
  SUSPENDED: '已停用',
}

export function OpsVehiclesPage({ listingOnly = false }: { listingOnly?: boolean }) {
  const { state, currentUser, reviewVehicle } = useAppData()
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [reviewing, setReviewing] = useState<BikeModel | null>(null)
  const [reason, setReason] = useState('车辆资料不完整')

  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const vehicles = state.bikes.filter(
    (bike) =>
      (!campusId || bike.campusId === campusId) &&
      (!listingOnly || bike.listingStatus !== 'DRAFT') &&
      (!query.trim() ||
        bike.name.includes(query) ||
        bike.brand.includes(query) ||
        bike.modelCode.includes(query)),
  )

  const handleReview = (approve: boolean) => {
    if (!reviewing) return
    const result = reviewVehicle(reviewing.id, approve, reason)
    setReviewing(null)
    toast({
      title: result.ok ? (approve ? '车辆审核通过' : '车辆已驳回') : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Vehicle management"
        title={listingOnly ? '出租管理' : '车辆管理'}
        description="审核车主提交的车辆资料与合规信息，处理违规车辆与下架。"
        actions={<Badge tone="brand" icon={<Bike size={12} />}>{vehicles.length} 台车辆</Badge>}
      />

      <div className="relative max-w-sm">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索车辆名称、品牌或型号"
          className="h-10 w-full rounded-control border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
        />
      </div>

      <div className="space-y-3">
        {vehicles.map((vehicle) => {
          const owner = state.users.find((user) => user.id === vehicle.ownerId)
          return (
            <article key={vehicle.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-4">
                  <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
                    <img src={vehicle.coverImage} alt={vehicle.name} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-ink">{vehicle.name}</h2>
                      <Badge
                        tone={
                          vehicle.listingStatus === 'PUBLISHED'
                            ? 'success'
                            : vehicle.listingStatus === 'PENDING_REVIEW'
                              ? 'warning'
                              : vehicle.listingStatus === 'REJECTED'
                                ? 'danger'
                                : 'neutral'
                        }
                      >
                        {listingLabel[vehicle.listingStatus]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-3">
                      {vehicle.brand} · {vehicle.modelCode} · {vehicle.rangeKm}km · {state.campuses.find((campus) => campus.id === vehicle.campusId)?.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-3">车主：{owner?.name ?? '未知'} · {owner?.phone}</p>
                    <p className="mt-2 text-sm text-brand-700">日租 {formatMoney(vehicle.pricing.dailyCents)}</p>
                    {vehicle.reviewNote ? (
                      <p className="mt-2 text-xs text-danger">审核意见：{vehicle.reviewNote}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {vehicle.listingStatus === 'PENDING_REVIEW' ? (
                    <>
                      <Button size="sm" onClick={() => { setReviewing(vehicle); setReason('资料完整，审核通过') }}>
                        审核
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            </article>
          )
        })}
        {vehicles.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-white py-12 text-center text-sm text-ink-3">
            没有匹配的车辆
          </p>
        ) : null}
      </div>

      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title="车辆资料审核"
        description={reviewing ? reviewing.name : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewing(null)}>取消</Button>
            <Button variant="danger" onClick={() => handleReview(false)}>驳回</Button>
            <Button onClick={() => handleReview(true)}>通过并上架</Button>
          </>
        }
      >
        <div className="mb-4 rounded-xl bg-warm-50 p-4 text-xs leading-6 text-ink-2">
          请核对车辆品牌、型号、续航、电池、照片与合规证明。演示环境不包含真实文件审核。
        </div>
        <Input
          label="审核意见"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="驳回原因或审核备注"
        />
      </Modal>
    </div>
  )
}
