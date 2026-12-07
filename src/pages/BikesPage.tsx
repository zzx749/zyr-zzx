import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { X } from 'lucide-react'
import { BikeCard } from '@/components/bike/BikeCard'
import { BikeSearchBar } from '@/components/bike/BikeSearchBar'
import { FilterBar } from '@/components/bike/FilterBar'
import { FilterSheet } from '@/components/bike/FilterSheet'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { CATEGORY_META } from '@/data/bikes'
import {
  checkAvailability,
  isRangeWithinListing,
} from '@/domain/availability'
import {
  formatDateRange,
  todayString,
  validateRentalRange,
} from '@/domain/dates'
import type { BikeCategory, BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'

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
  usePageMeta({
    title: '找车租车｜绿行 GreenRide',
    description:
      '按校园、日期、车型筛选校园个人车源，查看日租价格、续航与可租状态。',
  })

  const now = useMemo(() => new Date(), [])
  const today = todayString(now)
  const [params, setParams] = useSearchParams()

  const category = (params.get('category') ?? 'ALL') as BikeCategory | 'ALL'
  const query = params.get('q') ?? ''
  const sort = (params.get('sort') ?? 'recommended') as SortKey
  const campusId = params.get('campusId') ?? ''
  const start = params.get('start') ?? ''
  const end = params.get('end') ?? ''
  const availableOnly = params.get('availableOnly') === '1'

  const [filterStart, setFilterStart] = useState(start)
  const [filterEnd, setFilterEnd] = useState(end)
  const [dateError, setDateError] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [draftCategory, setDraftCategory] = useState(category)
  const [draftSort, setDraftSort] = useState(sort)
  const [draftAvailable, setDraftAvailable] = useState(availableOnly)
  const [draftCampus, setDraftCampus] = useState(campusId)
  const [draftStart, setDraftStart] = useState(start)
  const [draftEnd, setDraftEnd] = useState(end)
  const [sheetError, setSheetError] = useState('')

  useEffect(() => {
    setFilterStart(start)
    setFilterEnd(end)
  }, [start, end])

  const range = validateRentalRange(start, end, now)
  const hasDateFilter = Boolean(start && end && range.valid)

  const availability = useMemo(() => {
    if (!hasDateFilter) return null

    return Object.fromEntries(
      state.bikes.map((bike) => {
        if (
          !isRangeWithinListing(bike, start, end) ||
          range.days < bike.minRentalDays ||
          range.days > bike.maxRentalDays
        ) {
          return [
            bike.id,
            { available: false, freeUnitCount: 0, reason: 'OWNER_UNAVAILABLE' },
          ]
        }
        return [
          bike.id,
          checkAvailability({
            modelId: bike.id,
            startDate: start,
            endDate: end,
            units: state.units,
            orders: state.orders,
            seedReservations: state.seedReservations,
            now,
          }),
        ]
      }),
    )
  }, [
    hasDateFilter,
    now,
    start,
    end,
    range.days,
    state.bikes,
    state.orders,
    state.seedReservations,
    state.units,
  ])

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
  }, [availableOnly, availability, category, query, sort, state.bikes, campusId])

  const campusOptions = [
    { value: '', label: '全部校园' },
    ...state.campuses
      .filter((campus) => campus.status === 'ACTIVE')
      .map((campus) => ({ value: campus.id, label: campus.name })),
  ]

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!filterStart || !filterEnd) {
      setDateError('请选择完整的日期范围。')
      return
    }
    const validation = validateRentalRange(filterStart, filterEnd, now)
    if (!validation.valid) {
      setDateError(validation.message ?? '日期范围无效。')
      return
    }
    setDateError('')
    const next = new URLSearchParams(params)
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
    if (start) next.set('start', start)
    if (end) next.set('end', end)
    const suffix = next.toString()
    return `/bikes/${bike.id}${suffix ? `?${suffix}` : ''}`
  }

  const openSheet = () => {
    setDraftCategory(category)
    setDraftSort(sort)
    setDraftAvailable(availableOnly)
    setDraftCampus(campusId)
    setDraftStart(filterStart)
    setDraftEnd(filterEnd)
    setSheetError('')
    setSheetOpen(true)
  }

  const applySheet = () => {
    if (Boolean(draftStart) !== Boolean(draftEnd)) {
      setSheetError('请选择完整的开始和结束日期。')
      return
    }
    if (draftStart && draftEnd) {
      const validation = validateRentalRange(draftStart, draftEnd, now)
      if (!validation.valid) {
        setSheetError(validation.message ?? '日期范围无效。')
        return
      }
    }
    const next = new URLSearchParams(params)
    if (draftCampus) next.set('campusId', draftCampus)
    else next.delete('campusId')
    if (draftStart) next.set('start', draftStart)
    else next.delete('start')
    if (draftEnd) next.set('end', draftEnd)
    else next.delete('end')
    if (draftCategory === 'ALL') next.delete('category')
    else next.set('category', draftCategory)
    if (draftSort === 'recommended') next.delete('sort')
    else next.set('sort', draftSort)
    if (draftAvailable && draftStart && draftEnd) next.set('availableOnly', '1')
    else next.delete('availableOnly')
    setFilterStart(draftStart)
    setFilterEnd(draftEnd)
    setDateError('')
    setSheetError('')
    setParams(next, { replace: true })
    setSheetOpen(false)
  }

  const resetFilters = () => {
    setParams({}, { replace: true })
    setFilterStart('')
    setFilterEnd('')
    setDateError('')
    setDraftCategory('ALL')
    setDraftSort('recommended')
    setDraftAvailable(false)
    setDraftCampus('')
    setDraftStart('')
    setDraftEnd('')
    setSheetError('')
    setSheetOpen(false)
  }

  const categoryLabel =
    category === 'ALL'
      ? ''
      : CATEGORY_META.find((item) => item.key === category)?.label ?? ''
  const campusLabel =
    state.campuses.find((campus) => campus.id === campusId)?.name ?? ''

  const chips = [
    campusId
      ? { key: 'campusId', label: campusLabel, clear: () => updateParam('campusId', '') }
      : null,
    hasDateFilter
      ? {
          key: 'dates',
          label: formatDateRange(start, end),
          clear: () => {
            const next = new URLSearchParams(params)
            next.delete('start')
            next.delete('end')
            next.delete('availableOnly')
            setParams(next, { replace: true })
          },
        }
      : null,
    category !== 'ALL'
      ? {
          key: 'category',
          label: categoryLabel,
          clear: () => updateParam('category', ''),
        }
      : null,
    query
      ? {
          key: 'q',
          label: `搜索：${query}`,
          clear: () => updateParam('q', ''),
        }
      : null,
    availableOnly
      ? {
          key: 'availableOnly',
          label: '仅看可租',
          clear: () => updateParam('availableOnly', ''),
        }
      : null,
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[]

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-4 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-700">车源市场</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.5rem]">
            选一辆校园电动车
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
            校园个人车主发布的车辆。选择校园和日期后，查看价格、续航、车主认证与可租状态。
          </p>
        </div>
        <Badge tone="brand" className="w-fit">
          {bikes.length} 台车源
        </Badge>
      </div>

      <Card className="mt-6 p-4 sm:p-5">
        <div className="hidden lg:block">
        <BikeSearchBar
          campusId={campusId}
          campusOptions={campusOptions}
          startDate={filterStart}
          endDate={filterEnd}
          minDate={today}
          onCampusChange={(value) => updateParam('campusId', value)}
          onStartChange={(value) => {
            setFilterStart(value)
            setDateError('')
          }}
          onEndChange={(value) => {
            setFilterEnd(value)
            setDateError('')
          }}
          onSubmit={handleSearchSubmit}
          error={dateError}
          hint={
            hasDateFilter
              ? `${formatDateRange(start, end)} · 仅显示该时段可租车源`
              : '选择日期后可查看该时段的可租状态。'
          }
        />
        </div>

        <div className="mt-0 border-t-0 pt-0 lg:mt-4 lg:border-t lg:border-line lg:pt-4">
          <FilterBar
            category={category}
            categoryOptions={[
              { value: 'ALL', label: '全部车型' },
              ...CATEGORY_META.map((item) => ({ value: item.key, label: item.label })),
            ]}
            query={query}
            sort={sort}
            sortOptions={sortOptions}
            hasDateFilter={hasDateFilter}
            availableOnly={availableOnly}
            onCategoryChange={(value) => updateParam('category', value === 'ALL' ? '' : value)}
            onQueryChange={(value) => updateParam('q', value)}
            onSortChange={(value) =>
              updateParam('sort', value === 'recommended' ? '' : value)
            }
            onToggleAvailable={() => updateParam('availableOnly', availableOnly ? '' : '1')}
            onReset={resetFilters}
            onOpenSheet={openSheet}
          />
        </div>

        {chips.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-warm-50 px-3 text-xs text-ink-2 transition hover:border-brand-200 hover:text-ink"
              >
                {chip.label}
                <X size={12} />
              </button>
            ))}
          </div>
        ) : null}
      </Card>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-ink">
          {bikes.length > 0
            ? `找到 ${bikes.length} 台车源`
            : '没有找到匹配的车源'}
        </h2>
        <p className="text-xs text-ink-3">
          卡片标注「示例车辆」的图片为授权示例，非车主实拍。
        </p>
      </div>

      {bikes.length === 0 ? (
        <EmptyState
          className="mt-6"
          title="没有找到匹配的车源"
          description="试试更换校园、放宽日期范围，或清除分类与关键词。"
          action={
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              重置筛选
            </Button>
          }
        />
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onApply={applySheet}
        onReset={() => {
          setDraftCategory('ALL')
          setDraftSort('recommended')
          setDraftAvailable(false)
        }}
      >
        <Select
          label="校园"
          value={draftCampus}
          onChange={(event) => setDraftCampus(event.target.value)}
          options={campusOptions}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="开始日期"
            type="date"
            min={today}
            value={draftStart}
            onChange={(event) => setDraftStart(event.target.value)}
          />
          <Input
            label="结束日期"
            type="date"
            min={draftStart || today}
            value={draftEnd}
            onChange={(event) => setDraftEnd(event.target.value)}
          />
        </div>
        <Select
          label="车型分类"
          value={draftCategory}
          onChange={(event) =>
            setDraftCategory(event.target.value as BikeCategory | 'ALL')
          }
          options={[
            { value: 'ALL', label: '全部车型' },
            ...CATEGORY_META.map((item) => ({ value: item.key, label: item.label })),
          ]}
        />
        <Select
          label="排序方式"
          value={draftSort}
          onChange={(event) => setDraftSort(event.target.value as SortKey)}
          options={sortOptions}
        />
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control border border-line px-3 text-sm">
            <span>仅看可租</span>
            <input
              type="checkbox"
              checked={draftAvailable}
              disabled={!draftStart || !draftEnd}
              onChange={(event) => setDraftAvailable(event.target.checked)}
              className="size-4 accent-brand-600 disabled:opacity-40"
            />
          </label>
        {sheetError ? (
          <p className="text-xs text-danger" role="alert">
            {sheetError}
          </p>
        ) : (
          <p className="text-xs leading-6 text-ink-3">
            选择日期后可勾选「仅看可租」。应用后立即更新结果。
          </p>
        )}
      </FilterSheet>
    </Container>
  )
}
