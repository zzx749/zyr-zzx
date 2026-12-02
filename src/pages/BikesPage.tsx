import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { BikeCard } from '@/components/bike/BikeCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { CATEGORY_META } from '@/data/bikes'
import { checkAvailability } from '@/domain/availability'
import {
  formatDateRange,
  todayString,
  validateRentalRange,
} from '@/domain/dates'
import type { BikeCategory, BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'
import { cn } from '@/lib/cn'

type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'range-desc' | 'rating-desc'

const sortOptions = [
  { value: 'recommended', label: '推荐排序' },
  { value: 'price-asc', label: '日租从低到高' },
  { value: 'price-desc', label: '日租从高到低' },
  { value: 'range-desc', label: '续航优先' },
  { value: 'rating-desc', label: '评分优先' },
]

export function BikesPage() {
  const { state, isFavorite, toggleFavorite } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const now = useMemo(() => new Date(), [])
  const today = todayString(now)
  const [params, setParams] = useSearchParams()

  const category = (params.get('category') ?? 'ALL') as BikeCategory | 'ALL'
  const query = params.get('q') ?? ''
  const sort = (params.get('sort') ?? 'recommended') as SortKey
  const campusId = params.get('campusId') ?? ''
  const pickupStore = params.get('pickupStore') ?? ''
  const start = params.get('start') ?? ''
  const end = params.get('end') ?? ''
  const availableOnly = params.get('availableOnly') === '1'

  const [filterStore, setFilterStore] = useState(pickupStore)
  const [filterStart, setFilterStart] = useState(start)
  const [filterEnd, setFilterEnd] = useState(end)
  const [dateError, setDateError] = useState('')

  const range = validateRentalRange(start, end, now)
  const hasDateFilter = Boolean(pickupStore && start && end && range.valid)

  const availability = useMemo(() => {
    if (!hasDateFilter) return null

    return Object.fromEntries(
      state.bikes.map((bike) => [
        bike.id,
        checkAvailability({
          modelId: bike.id,
          storeId: pickupStore,
          startDate: start,
          endDate: end,
          units: state.units,
          stores: state.stores,
          orders: state.orders,
          seedReservations: state.seedReservations,
          now,
        }),
      ]),
    )
  }, [hasDateFilter, now, pickupStore, start, end, state.bikes, state.orders, state.seedReservations, state.stores, state.units])

  const bikes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    let result = state.bikes.filter((bike) => {
      if (bike.status !== 'ACTIVE' || bike.listingStatus !== 'PUBLISHED') return false
      if (campusId && bike.campusId !== campusId) return false
      if (category !== 'ALL' && bike.category !== category) return false
      if (
        normalizedQuery &&
        ![bike.name, bike.brand, bike.modelCode, bike.description, ...bike.highlights]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery)
      ) {
        return false
      }
      if (availableOnly && availability && !availability[bike.id]?.available) {
        return false
      }
      return true
    })

    result = [...result].sort((a, b) => {
      switch (sort) {
        case 'price-asc':
          return a.pricing.dailyCents - b.pricing.dailyCents
        case 'price-desc':
          return b.pricing.dailyCents - a.pricing.dailyCents
        case 'range-desc':
          return b.rangeKm - a.rangeKm
        case 'rating-desc':
          return b.rating - a.rating
        default:
          return a.sortOrder - b.sortOrder
      }
    })

    return result
  }, [availableOnly, availability, category, query, sort, state.bikes])

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const handleAvailabilityFilter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!filterStore || !filterStart || !filterEnd) {
      setDateError('请选择门店和完整的日期范围。')
      return
    }
    const validation = validateRentalRange(filterStart, filterEnd, now)
    if (!validation.valid) {
      setDateError(validation.message ?? '日期范围无效。')
      return
    }
    setDateError('')
    const next = new URLSearchParams(params)
    next.set('pickupStore', filterStore)
    next.set('start', filterStart)
    next.set('end', filterEnd)
    setParams(next, { replace: true })
  }

  const handleFavorite = (bike: BikeModel) => {
    const result = toggleFavorite(bike.id)
    if (result === 'auth-required') {
      toast({ title: '请先登录后收藏', tone: 'info' })
      navigate(`/login?redirect=${encodeURIComponent('/bikes')}`)
      return
    }
    toast({
      title: result === 'added' ? '已加入收藏' : '已取消收藏',
      description: bike.name,
      tone: 'success',
    })
  }

  const buildDetailHref = (bike: BikeModel) => {
    const next = new URLSearchParams()
    if (campusId) next.set('campusId', campusId)
    if (pickupStore) next.set('pickupStore', pickupStore)
    if (start) next.set('start', start)
    if (end) next.set('end', end)
    const suffix = next.toString()
    return `/bikes/${bike.id}${suffix ? `?${suffix}` : ''}`
  }

  const resetFilters = () => {
    setParams({}, { replace: true })
    setFilterStore('')
    setFilterStart('')
    setFilterEnd('')
    setDateError('')
  }

  return (
    <Container className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Bike collection
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            选一辆适合你的车
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-ink-2">
            城市通勤、轻便折叠、长续航与复古休闲。选择日期和门店后，可查看真实库存状态。
          </p>
        </div>
        <Badge tone="brand">{bikes.length} 款可租车型</Badge>
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <SlidersHorizontal size={16} className="text-brand-600" />
          可租筛选
        </div>
        <form
          onSubmit={handleAvailabilityFilter}
          className="mt-4 grid gap-3 lg:grid-cols-[1.1fr_1fr_1fr_auto_auto] lg:items-end"
        >
          <Select
            label="取车门店"
            value={filterStore}
            onChange={(event) => setFilterStore(event.target.value)}
            options={[
              { value: '', label: '不限门店' },
              ...state.stores.map((store) => ({
                value: store.id,
                label: `${store.name} · ${store.district}`,
              })),
            ]}
          />
          <Input
            label="开始日期"
            type="date"
            min={today}
            value={filterStart}
            onChange={(event) => setFilterStart(event.target.value)}
          />
          <Input
            label="结束日期"
            type="date"
            min={filterStart || today}
            value={filterEnd}
            onChange={(event) => setFilterEnd(event.target.value)}
          />
          <Button type="submit" size="md">
            应用
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => {
              setFilterStore('')
              setFilterStart('')
              setFilterEnd('')
              setDateError('')
              const next = new URLSearchParams(params)
              next.delete('pickupStore')
              next.delete('start')
              next.delete('end')
              next.delete('availableOnly')
              setParams(next, { replace: true })
            }}
          >
            清除日期
          </Button>
        </form>
        {dateError ? (
          <p className="mt-2 text-xs text-danger">{dateError}</p>
        ) : hasDateFilter ? (
          <p className="mt-2 text-xs text-ink-3">
            {state.stores.find((store) => store.id === pickupStore)?.name} ·{' '}
            {formatDateRange(start, end)}
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
              category === 'ALL'
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-line bg-white text-ink-2 hover:border-brand-200',
            )}
          >
            全部
          </button>
          {CATEGORY_META.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => updateParam('category', item.key)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                category === item.key
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-line bg-white text-ink-2 hover:border-brand-200',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={campusId}
            onChange={(event) => updateParam('campusId', event.target.value)}
            className="h-10 rounded-control border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500"
            aria-label="按校园筛选"
          >
            <option value="">全部校园</option>
            {state.campuses.filter((campus) => campus.status === 'ACTIVE').map((campus) => (
              <option key={campus.id} value={campus.id}>{campus.name}</option>
            ))}
          </select>
          <div className="relative min-w-52">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <input
              value={query}
              onChange={(event) => updateParam('q', event.target.value)}
              placeholder="搜索车型、型号或特点"
              className="h-10 w-full rounded-control border border-line bg-white pl-9 pr-3 text-sm outline-none transition focus:border-brand-500"
              aria-label="搜索车型"
            />
          </div>
          <select
            value={sort}
            onChange={(event) => updateParam('sort', event.target.value)}
            className="h-10 rounded-control border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500"
            aria-label="排序方式"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {hasDateFilter ? (
            <button
              type="button"
              onClick={() => updateParam('availableOnly', availableOnly ? '' : '1')}
              className={cn(
                'inline-flex h-10 items-center gap-1.5 rounded-control border px-3 text-xs font-medium transition',
                availableOnly
                  ? 'border-brand-600 bg-brand-50 text-brand-800'
                  : 'border-line bg-white text-ink-2 hover:border-brand-200',
              )}
            >
              <Filter size={14} />
              仅看可租
            </button>
          ) : null}
        </div>
      </div>

      {bikes.length === 0 ? (
        <EmptyState
          className="mt-8"
          title="没有找到匹配的车型"
          description="试试更换分类、关键词或日期范围。"
          action={
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              <RotateCcw size={14} />
              重置筛选
            </Button>
          }
        />
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {bikes.map((bike) => {
            const availabilityResult = availability?.[bike.id]
            return (
              <BikeCard
                key={bike.id}
                bike={bike}
                detailHref={buildDetailHref(bike)}
                isFavorite={isFavorite(bike.id)}
                onToggleFavorite={handleFavorite}
                availability={
                  availabilityResult
                    ? availabilityResult.available
                      ? { label: '可租', tone: 'success' }
                      : { label: '已租满', tone: 'danger' }
                    : undefined
                }
              />
            )
          })}
        </div>
      )}
    </Container>
  )
}
