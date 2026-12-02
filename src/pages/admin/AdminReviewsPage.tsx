import { Star } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { useAppData } from '@/features/appData/AppDataContext'

export function AdminReviewsPage() {
  const { state } = useAppData()
  const bikes = [...state.bikes].sort((a, b) => b.rating - a.rating)

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Reviews"
        title="评价管理"
        description="当前版本展示车辆评分聚合，用于演示全平台评价概览。违规评价处理将在正式评价模块接入。"
        actions={<Badge tone="brand" icon={<Star size={12} />}>{bikes.length} 款车型</Badge>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {bikes.map((bike) => (
          <article key={bike.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">{bike.name}</h2>
                <p className="mt-1 text-xs text-ink-3">{bike.brand} · {bike.modelCode}</p>
              </div>
              <Badge tone="warning">★ {bike.rating.toFixed(1)}</Badge>
            </div>
            <p className="mt-4 text-xs text-ink-2">{bike.reviewCount} 条评价 · 最近 30 天</p>
            <div className="mt-3 h-2 rounded-full bg-warm-100">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${(bike.rating / 5) * 100}%` }} />
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
