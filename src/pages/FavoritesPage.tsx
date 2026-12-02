import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { BikeCard } from '@/components/bike/BikeCard'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import type { BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

export function FavoritesPage() {
  const { state, currentUser, isFavorite, toggleFavorite } = useAppData()
  const { toast } = useToast()
  const favoriteBikes = currentUser
    ? state.favorites
        .filter((favorite) => favorite.userId === currentUser.id)
        .map((favorite) =>
          state.bikes.find((bike) => bike.id === favorite.bikeId),
        )
        .filter((bike): bike is BikeModel => Boolean(bike))
    : []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Favorites
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">我的收藏</h1>
          <p className="mt-1 text-xs text-ink-3">
            收藏喜欢的车型，下次可以直接找到并预约。
          </p>
        </div>
        <Badge tone="brand" icon={<Heart size={12} />}>
          {favoriteBikes.length} 款
        </Badge>
      </div>

      {favoriteBikes.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {favoriteBikes.map((bike) => (
            <BikeCard
              key={bike.id}
              bike={bike}
              detailHref={`/bikes/${bike.id}`}
              isFavorite={isFavorite(bike.id)}
              onToggleFavorite={(item) => {
                const result = toggleFavorite(item.id)
                toast({
                  title: result === 'removed' ? '已取消收藏' : '已加入收藏',
                  description: item.name,
                  tone: 'success',
                })
              }}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Heart size={22} />}
          title="还没有收藏车型"
          description="在车型列表点击心形按钮，把喜欢的车收在这里。"
          action={
            <Link
              to="/bikes"
              className="inline-flex rounded-control bg-brand-600 px-4 py-2 text-sm font-medium text-white"
            >
              去选车
            </Link>
          }
        />
      )}
    </div>
  )
}
