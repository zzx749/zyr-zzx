import { Link } from 'react-router-dom'
import { Edit3, Plus, Send, Store, Undo2 } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { formatMoney } from '@/domain/money'
import type { BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

const statusLabel: Record<BikeModel['listingStatus'], { label: string; tone: 'neutral' | 'warning' | 'success' | 'danger' }> = {
  DRAFT: { label: '草稿', tone: 'neutral' },
  PENDING_REVIEW: { label: '审核中', tone: 'warning' },
  PUBLISHED: { label: '已发布', tone: 'success' },
  REJECTED: { label: '已驳回', tone: 'danger' },
  UNPUBLISHED: { label: '已下架', tone: 'neutral' },
  SUSPENDED: { label: '已停用', tone: 'danger' },
}

export function OwnerVehiclesPage() {
  const {
    state,
    currentUser,
    submitVehicleForReview,
    publishVehicle,
    unpublishVehicle,
  } = useAppData()
  const { toast } = useToast()
  if (!currentUser) return null
  const vehicles = state.bikes.filter((bike) => bike.ownerId === currentUser.id)

  const run = (label: string, action: () => { ok: boolean; message?: string }) => {
    const result = action()
    toast({
      title: result.ok ? label : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="My vehicles"
        title="我的车辆"
        description="添加车辆、提交审核、设置出租价格并管理上架状态。"
        actions={
          <ButtonLink to="/owner/vehicles/new" size="sm" iconLeft={<Plus size={15} />}>
            添加车辆
          </ButtonLink>
        }
      />

      {vehicles.length === 0 ? (
        <EmptyState
          title="还没有车辆"
          description="添加第一台车辆，提交运营审核后即可发布出租。"
          action={
            <ButtonLink to="/owner/vehicles/new" size="sm">
              添加车辆
            </ButtonLink>
          }
        />
      ) : (
        <div className="space-y-3">
          {vehicles.map((vehicle) => {
            const status = statusLabel[vehicle.listingStatus]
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
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-3">
                        {vehicle.brand} · {vehicle.modelCode} · {vehicle.rangeKm}km 续航 ·{' '}
                        {state.campuses.find((campus) => campus.id === vehicle.campusId)?.name}
                      </p>
                      <p className="mt-2 text-sm text-brand-700">
                        日租 {formatMoney(vehicle.pricing.dailyCents)} · 周租{' '}
                        {formatMoney(vehicle.pricing.weeklyCents)} · 月租{' '}
                        {formatMoney(vehicle.pricing.monthlyCents)}
                      </p>
                      {vehicle.reviewNote ? (
                        <p className="mt-2 text-xs text-danger">审核意见：{vehicle.reviewNote}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <Link
                      to={`/owner/vehicles/${vehicle.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:border-brand-200"
                    >
                      <Edit3 size={14} />
                      编辑
                    </Link>
                    {vehicle.listingStatus === 'DRAFT' || vehicle.listingStatus === 'REJECTED' ? (
                      <Button
                        size="sm"
                        onClick={() => run('已提交审核', () => submitVehicleForReview(vehicle.id))}
                        iconLeft={<Send size={14} />}
                      >
                        提交审核
                      </Button>
                    ) : null}
                    {vehicle.listingStatus === 'UNPUBLISHED' ? (
                      <Button
                        size="sm"
                        onClick={() => run('车辆已上架', () => publishVehicle(vehicle.id))}
                        iconLeft={<Store size={14} />}
                      >
                        上架
                      </Button>
                    ) : null}
                    {vehicle.listingStatus === 'PUBLISHED' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => run('车辆已下架', () => unpublishVehicle(vehicle.id))}
                        iconLeft={<Undo2 size={14} />}
                      >
                        下架
                      </Button>
                    ) : null}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
