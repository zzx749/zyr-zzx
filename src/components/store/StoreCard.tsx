import { Clock3, MapPin, Phone } from 'lucide-react'
import type { Store } from '@/domain/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

export interface StoreCardProps {
  store: Store
  onCopyAddress?: (store: Store) => void
}

export function StoreCard({ store, onCopyAddress }: StoreCardProps) {
  return (
    <article className="surface-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink">{store.name}</h3>
          <p className="mt-1 text-xs text-ink-3">{store.district}</p>
        </div>
        <Badge tone={store.status === 'OPEN' ? 'success' : 'neutral'}>
          {store.status === 'OPEN' ? '营业中' : '休息中'}
        </Badge>
      </div>

      <div className="mt-4 space-y-2.5 text-sm text-ink-2">
        <p className="flex items-start gap-2">
          <MapPin size={16} className="mt-0.5 shrink-0 text-brand-600" />
          {store.address}
        </p>
        <p className="flex items-center gap-2">
          <Clock3 size={16} className="shrink-0 text-brand-600" />
          {store.hours}
        </p>
        <p className="flex items-center gap-2">
          <Phone size={16} className="shrink-0 text-brand-600" />
          {store.phone}
        </p>
      </div>

      {onCopyAddress ? (
        <Button
          className="mt-5"
          size="sm"
          variant="secondary"
          fullWidth
          onClick={() => onCopyAddress(store)}
        >
          复制门店地址
        </Button>
      ) : null}
    </article>
  )
}
