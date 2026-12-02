import { Heart, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_LABEL } from '@/data/bikes'
import type { BikeModel } from '@/domain/types'
import { cn } from '@/lib/cn'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { Price } from '@/components/ui/Price'

const categoryTone: Record<BikeModel['category'], string> = {
  CITY: 'bg-[#eeeee4]',
  FOLDING: 'bg-[#e7efe9]',
  LONG_RANGE: 'bg-[#e9ede7]',
  RETRO: 'bg-[#f0e9dd]',
}

export interface BikeCardProps {
  bike: BikeModel
  detailHref?: string
  isFavorite?: boolean
  onToggleFavorite?: (bike: BikeModel) => void
  availability?: { label: string; tone?: BadgeTone }
  className?: string
}

export function BikeCard({
  bike,
  detailHref,
  isFavorite = false,
  onToggleFavorite,
  availability,
  className,
}: BikeCardProps) {
  const availabilityLabel =
    availability?.label ?? (bike.status === 'ACTIVE' ? '查看可租日期' : '已下架')
  const availabilityTone =
    availability?.tone ?? (bike.status === 'ACTIVE' ? 'brand' : 'neutral')

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card',
        className,
      )}
    >
      {detailHref ? (
        <Link
          to={detailHref}
          className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          aria-label={`查看 ${bike.name} 详情`}
        />
      ) : null}

      <div className="pointer-events-none relative z-10 flex h-full flex-col">
        <div
          className={cn(
            'relative aspect-[4/3] overflow-hidden',
            categoryTone[bike.category],
          )}
        >
          <img
            src={bike.coverImage}
            alt={`${bike.brand} ${bike.name} 车型示意图`}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <Badge
              tone="outline"
              className="border-white/70 bg-white/85 backdrop-blur"
            >
              {CATEGORY_LABEL[bike.category]}
            </Badge>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-3">
                {bike.brand} · {bike.modelCode}
              </p>
              <h3 className="mt-1 truncate text-base font-semibold text-ink">
                {bike.name}
              </h3>
            </div>
            <span className="shrink-0 rounded-full bg-warm-50 px-2 py-1 text-xs font-medium text-ink-2">
              ★ {bike.rating.toFixed(1)}
            </span>
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-2">
            {bike.description}
          </p>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <Zap size={14} className="text-brand-600" />
              续航 {bike.rangeKm}km
            </span>
            <span>{bike.batteryCapacity}</span>
            <span>{bike.specs.motorW}W</span>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
            <div>
              <Price cents={bike.pricing.dailyCents} suffix="/ 天起" tone="brand" />
              <p className="mt-1 text-xs text-ink-3">
                押金 ¥{Math.round(bike.pricing.depositCents / 100)} 可退
              </p>
            </div>
            <Badge tone={availabilityTone}>{availabilityLabel}</Badge>
          </div>
        </div>
      </div>

      {onToggleFavorite ? (
        <button
          type="button"
          onClick={() => onToggleFavorite(bike)}
          className={cn(
            'absolute right-3 top-3 z-20 flex size-9 items-center justify-center rounded-full border border-white/80 bg-white/85 text-ink-2 shadow-sm backdrop-blur transition hover:text-brand-700',
            isFavorite && 'border-brand-200 bg-brand-50 text-brand-700',
          )}
          aria-label={isFavorite ? `取消收藏 ${bike.name}` : `收藏 ${bike.name}`}
          aria-pressed={isFavorite}
        >
          <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      ) : null}
    </article>
  )
}
