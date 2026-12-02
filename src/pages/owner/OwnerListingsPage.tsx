import { Link } from 'react-router-dom'
import { Edit3, Store, Undo2 } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { formatMoney } from '@/domain/money'
import { useAppData } from '@/features/appData/AppDataContext'

export function OwnerListingsPage() {
  const { state, currentUser, publishVehicle, unpublishVehicle } = useAppData()
  const { toast } = useToast()
  if (!currentUser) return null
  const vehicles = state.bikes.filter(
    (bike) =>
      bike.ownerId === currentUser.id &&
      ['PUBLISHED', 'UNPUBLISHED', 'REJECTED', 'SUSPENDED'].includes(bike.listingStatus),
  )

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
        eyebrow="Listing management"
        title="出租管理"
        description="查看已通过审核的车辆，管理上架状态与出租价格。"
      />

      {vehicles.length === 0 ? (
        <EmptyState
          title="暂无可管理车辆"
          description="车辆通过审核后会进入出租管理。"
          action={
            <Link to="/owner/vehicles" className="text-sm font-medium text-brand-700">
              去我的车辆
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {vehicles.map((vehicle) => (
            <article key={vehicle.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">{vehicle.name}</h2>
                  <p className="mt-1 text-xs text-ink-3">
                    {vehicle.brand} · {vehicle.modelCode} · {vehicle.rangeKm}km
                  </p>
                </div>
                <Badge
                  tone={
                    vehicle.listingStatus === 'PUBLISHED'
                      ? 'success'
                      : vehicle.listingStatus === 'REJECTED' || vehicle.listingStatus === 'SUSPENDED'
                        ? 'danger'
                        : 'neutral'
                  }
                >
                  {vehicle.listingStatus === 'PUBLISHED'
                    ? '出租中'
                    : vehicle.listingStatus === 'UNPUBLISHED'
                      ? '已下架'
                      : vehicle.listingStatus === 'REJECTED'
                        ? '已驳回'
                        : '已停用'}
                </Badge>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-warm-50 p-3 text-center text-xs">
                <div>
                  <p className="text-ink-3">日租</p>
                  <p className="num mt-1 font-medium text-ink">{formatMoney(vehicle.pricing.dailyCents)}</p>
                </div>
                <div>
                  <p className="text-ink-3">周租</p>
                  <p className="num mt-1 font-medium text-ink">{formatMoney(vehicle.pricing.weeklyCents)}</p>
                </div>
                <div>
                  <p className="text-ink-3">月租</p>
                  <p className="num mt-1 font-medium text-ink">{formatMoney(vehicle.pricing.monthlyCents)}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={`/owner/vehicles/${vehicle.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:border-brand-200"
                >
                  <Edit3 size={14} />
                  编辑价格
                </Link>
                {vehicle.listingStatus === 'UNPUBLISHED' ? (
                  <Button size="sm" onClick={() => run('车辆已上架', () => publishVehicle(vehicle.id))} iconLeft={<Store size={14} />}>
                    上架
                  </Button>
                ) : vehicle.listingStatus === 'PUBLISHED' ? (
                  <Button size="sm" variant="secondary" onClick={() => run('车辆已下架', () => unpublishVehicle(vehicle.id))} iconLeft={<Undo2 size={14} />}>
                    下架
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
