import { BadgeCheck, Heart, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SourceBadge } from '@/components/bike/SourceBadge'
import { Price } from '@/components/ui/Price'
import { MediaFrame } from '@/components/ui/MediaFrame'
import { CATEGORY_LABEL } from '@/data/bikes'
import { resolveBikeMedia } from '@/data/bikeMedia'
import type { BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'
import { cn } from '@/lib/cn'

export interface BikeCardProps {
  bike: BikeModel
  detailHref?: string
  isFavorite?: boolean
  onToggleFavorite?: (bike: BikeModel) => void
  availability?: { label: string; tone?: 'success' | 'danger' | 'brand' }
  className?: string
}

function availabilityDotClass(label: string) {
  if (label.includes('已租') || label.includes('不可')) return 'bg-danger'
  if (label.includes('可租')) return 'bg-success'
  return 'bg-brand-500'
}

export function BikeCard({
  bike,
  detailHref,
  isFavorite = false,
  onToggleFavorite,
  availability,
  className,
}: BikeCardProps) {
  const { state } = useAppData()
  const media = resolveBikeMedia(bike)
  const campus = state.campuses.find((item) => item.id === bike.campusId)
  const owner = state.users.find((item) => item.id === bike.ownerId)
  const availabilityLabel =
    availability?.label ?? (bike.status === 'ACTIVE' ? '可租' : '已下架')

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card',
        className,
      )}
    >
      {detailHref ? (
        <Link
          to={detailHref}
          className="absolute inset-0 z-0 rounded-card"
          aria-label={`查看 ${bike.name} 详情`}
        />
      ) : null}

      <div className="pointer-events-none relative z-10 flex h-full flex-col">
        <div className="relative overflow-hidden">
          <MediaFrame
            src={media.images[0].src}
            alt={media.images[0].alt}
            ratio="3/2"
            className="rounded-none"
            imgClassName="transition duration-500 group-hover:scale-[1.03]"
            fallback="/images/bike-placeholder.svg"
          />
          <div className="absolute left-3 top-3 z-20 flex flex-wrap gap-2">
            <SourceBadge kind={media.kind} />
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center justify-between gap-3 text-xs text-ink-3">
            <span>
              {bike.brand} · {bike.modelCode}
            </span>
            <span className="num shrink-0">★ {bike.rating.toFixed(1)}</span>
          </div>

          <h3 className="mt-1.5 truncate text-lg font-semibold text-ink">
            {bike.name}
          </h3>

          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
            <span>{campus?.shortName ?? campus?.name ?? '校园车源'}</span>
            <span className="text-ink-3">·</span>
            <span className="inline-flex items-center gap-1">
              {owner?.name ?? '个人车主'}
              {owner?.ownerVerification.status === 'APPROVED' ? (
                <BadgeCheck size={12} className="text-brand-600" />
              ) : null}
            </span>
            <span className="rounded-full bg-warm-100 px-2 py-0.5 text-ink-2">
              {CATEGORY_LABEL[bike.category]}
            </span>
          </p>

          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-2">
            <span className="inline-flex items-center gap-1">
              <Zap size={13} className="text-brand-600" />
              {bike.rangeKm}km 续航
            </span>
            <span>{bike.batteryCapacity}</span>
            <span>{bike.specs.motorW}W</span>
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-2">
            {bike.description}
          </p>

          <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
            <div className="min-w-0">
              <Price cents={bike.pricing.dailyCents} suffix="/ 天" tone="brand" />
              <p className="mt-1 truncate text-xs text-ink-3">
                周租 ¥{Math.round(bike.pricing.weeklyCents / 100)} · 押金 ¥
                {Math.round(bike.pricing.depositCents / 100)} 可退
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1.5 pb-1 text-xs font-medium text-ink-2">
              <span
                className={cn('size-1.5 rounded-full', availabilityDotClass(availabilityLabel))}
                aria-hidden
              />
              {availabilityLabel}
            </span>
          </div>
        </div>
      </div>

      {onToggleFavorite ? (
        <button
          type="button"
          onClick={() => onToggleFavorite(bike)}
          className={cn(
            'absolute right-3 top-3 z-20 flex size-11 items-center justify-center rounded-full border border-white/80 bg-white/90 text-ink-2 shadow-sm backdrop-blur transition hover:text-brand-700 lg:size-10',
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
