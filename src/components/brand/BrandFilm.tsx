import { cn } from '@/lib/cn'

export interface BrandFilmProps {
  poster: string
  posterAlt: string
  /** Add this once the AI brand film ships; the poster is used until then. */
  videoSrc?: string
  className?: string
}

export function BrandFilm({ poster, posterAlt, videoSrc, className }: BrandFilmProps) {
  if (videoSrc) {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-media border border-line bg-media',
          className,
        )}
      >
        <video
          className="aspect-video w-full object-cover"
          controls
          playsInline
          preload="none"
          poster={poster}
        >
          <source src={videoSrc} />
        </video>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-media border border-line bg-media',
        className,
      )}
    >
      <img
        src={poster}
        alt={posterAlt}
        loading="lazy"
        decoding="async"
        className="aspect-video w-full object-cover"
      />
      <p className="absolute left-4 top-4 rounded-full bg-ink/85 px-3 py-1.5 text-xs font-medium text-white">
        品牌片 · 制作中
      </p>
    </div>
  )
}
