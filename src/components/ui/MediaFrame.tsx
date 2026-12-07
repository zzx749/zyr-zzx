import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '@/lib/cn'

export type MediaRatio = '3/2' | '4/3' | '1/1' | '16/9' | '4/5'

const ratioStyles: Record<MediaRatio, string> = {
  '3/2': 'aspect-[3/2]',
  '4/3': 'aspect-[4/3]',
  '1/1': 'aspect-square',
  '16/9': 'aspect-video',
  '4/5': 'aspect-[4/5]',
}

export interface MediaFrameProps {
  src: string
  alt: string
  ratio?: MediaRatio
  className?: string
  imgClassName?: string
  loading?: 'lazy' | 'eager'
  fetchPriority?: 'high' | 'low' | 'auto'
  sizes?: string
  fetchSrc?: string
  objectPosition?: string
  fallback?: string
  emptyLabel?: string
}

export function MediaFrame({
  src,
  alt,
  ratio = '3/2',
  className,
  imgClassName,
  loading = 'lazy',
  fetchPriority,
  sizes,
  objectPosition = 'center',
  fallback = '/images/bike-placeholder.svg',
  emptyLabel = '暂无图片',
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false)
  const [fallbackFailed, setFallbackFailed] = useState(false)
  const currentSrc = failed ? fallback : src

  if (failed && fallbackFailed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-media bg-media text-ink-3',
          ratioStyles[ratio],
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <span className="flex flex-col items-center gap-2 text-xs">
          <ImageOff size={20} />
          {emptyLabel}
        </span>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-media bg-media',
        ratioStyles[ratio],
        className,
      )}
    >
      <img
        src={currentSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        sizes={sizes}
        style={{ objectPosition }}
        onError={() => {
          if (!failed) setFailed(true)
          else setFallbackFailed(true)
        }}
        className={cn(
          'h-full w-full object-cover transition duration-500',
          imgClassName,
        )}
      />
    </div>
  )
}
