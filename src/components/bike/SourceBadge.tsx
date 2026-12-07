import { Badge } from '@/components/ui/Badge'
import type { MediaKind } from '@/data/bikeMedia'
import { cn } from '@/lib/cn'

const labels: Record<MediaKind, string> = {
  OWNER: '车主实拍',
  STOCK: '示例车辆',
  PLACEHOLDER: '暂无车辆图片',
}

export function SourceBadge({
  kind,
  className,
}: {
  kind: MediaKind
  className?: string
}) {
  return (
    <Badge
      tone={kind === 'OWNER' ? 'brand' : 'outline'}
      className={cn(
        'bg-white/90 text-xs backdrop-blur-sm',
        kind === 'OWNER' && 'bg-brand-50 text-brand-800',
        className,
      )}
    >
      {labels[kind]}
    </Badge>
  )
}
