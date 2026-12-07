import { resolveBikeMedia } from '@/data/bikeMedia'
import type { BikeModel } from '@/domain/types'
import { cn } from '@/lib/cn'

export function BikeThumb({
  bike,
  className,
  imgClassName,
}: {
  bike?: BikeModel
  className?: string
  imgClassName?: string
}) {
  const media = bike ? resolveBikeMedia(bike) : null
  const image = media?.images[0]

  return (
    <img
      src={image?.src ?? '/images/bike-placeholder.svg'}
      alt={image?.alt ?? '车辆图片'}
      loading="lazy"
      decoding="async"
      className={cn('h-full w-full object-cover', className, imgClassName)}
    />
  )
}
