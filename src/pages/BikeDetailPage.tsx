import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { startOfMonth } from 'date-fns'
import {
  ArrowRight,
  BatteryCharging,
  Check,
  ChevronRight,
  Gauge,
  Heart,
  MapPin,
  Weight,
  Zap,
} from 'lucide-react'
import { BikeCard } from '@/components/bike/BikeCard'
import {
  DateRangeCalendar,
  type CalendarRange,
} from '@/components/booking/DateRangeCalendar'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { Price } from '@/components/ui/Price'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { CATEGORY_LABEL } from '@/data/bikes'
import { checkAvailability, getDayAvailability } from '@/domain/availability'
import {
  addDaysToDateString,
  eachDateInRentalRange,
  formatDateRange,
  todayString,
  validateRentalRange,
} from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { calculateQuote } from '@/domain/pricing'
import type { BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

export function BikeDetailPage() {
  const { bikeId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { state, isFavorite, toggleFavorite } = useAppData()
  const { toast } = useToast()
  const now = useMemo(() => new Date(), [])
  const today = todayString(now)

  const bike = state.bikes.find((item) => item.id === bikeId)
  const [pickupStoreId, setPickupStoreId] = useState(
    searchParams.get('pickupStore') ?? state.stores[0]?.id ?? '',
  )
  const [returnStoreId, setReturnStoreId] = useState(
    searchParams.get('pickupStore') ?? state.stores[0]?.id ?? '',
  )
  const [range, setRange] = useState<CalendarRange>(() => ({
    startDate: searchParams.get('start') ?? today,
    endDate: searchParams.get('end') ?? addDaysToDateString(today, 4),
  }))
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(now))

  if (!bike) {
    return (
      <Container className="py-20">
        <EmptyState
          title="没有找到这个车型"
          description="车型可能已下架，去看看其他可租车型。"
          action={
            <ButtonLink to="/bikes" variant="secondary" size="sm">
              返回车型列表
            </ButtonLink>
          }
        />
      </Container>
    )
  }

  const rangeValidation = validateRentalRange(
    range.startDate ?? '',
    range.endDate ?? '',
    now,
  )

  const availability = pickupStoreId
    ? checkAvailability({
        modelId: bike.id,
        storeId: pickupStoreId,
        startDate: range.startDate ?? '',
        endDate: range.endDate ?? '',
        units: state.units,
        stores: state.stores,
        orders: state.orders,
        seedReservations: state.seedReservations,
        now,
      })
    : null

  const quote =
    rangeValidation.valid && pickupStoreId
      ? calculateQuote({
          bike,
          rentalDays: rangeValidation.days,
          insuranceSelected: false,
          isOneWay: pickupStoreId !== returnStoreId,
          coupon: null,
          now,
        })
      : null

  const getDayState = (date: string) =>
    pickupStoreId
      ? getDayAvailability({
          date,
          modelId: bike.id,
          storeId: pickupStoreId,
          units: state.units,
          stores: state.stores,
          orders: state.orders,
          seedReservations: state.seedReservations,
          now,
        }).status
      : 'UNAVAILABLE'

  const isRangeSelectable = (startDate: string, endDate: string) => {
    const validation = validateRentalRange(startDate, endDate, now)
    if (!validation.valid) return false
    return eachDateInRentalRange(startDate, endDate).every(
      (date) => getDayState(date) === 'AVAILABLE',
    )
  }

  const handleFavorite = (target: BikeModel = bike) => {
    const result = toggleFavorite(target.id)
    if (result === 'auth-required') {
      toast({ title: '请先登录后收藏', tone: 'info' })
      navigate(`/login?redirect=${encodeURIComponent(`/bikes/${target.id}`)}`)
      return
    }
    toast({
      title: result === 'added' ? '已加入收藏' : '已取消收藏',
      description: target.name,
      tone: 'success',
    })
  }

  const handleBook = () => {
    if (!rangeValidation.valid) {
      toast({
        title: rangeValidation.message ?? '请选择有效日期',
        tone: 'error',
      })
      return
    }
    if (!availability?.available) {
      toast({
        title: '该时段暂不可租',
        description: '请更换日期或取车门店。',
        tone: 'error',
      })
      return
    }

    const params = new URLSearchParams({
      start: range.startDate ?? '',
      end: range.endDate ?? '',
      pickup: pickupStoreId,
      return: returnStoreId,
    })
    navigate(`/booking/${bike.id}?${params.toString()}`)
  }

  const owner = state.users.find((item) => item.id === bike.ownerId)
  const campus = state.campuses.find((item) => item.id === bike.campusId)
  const isPublished = bike.listingStatus === 'PUBLISHED'

  const relatedBikes = state.bikes
    .filter(
      (item) =>
        item.id !== bike.id &&
        item.status === 'ACTIVE' &&
        item.category === bike.category,
    )
    .slice(0, 3)

  return (
    <Container className="py-8 sm:py-12">
      <nav className="flex items-center gap-1.5 text-xs text-ink-3">
        <Link to="/" className="hover:text-ink">首页</Link>
        <ChevronRight size={12} />
        <Link to="/bikes" className="hover:text-ink">租车</Link>
        <ChevronRight size={12} />
        <span className="text-ink-2">{bike.name}</span>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="min-w-0">
          <div className="flex aspect-[4/3] items-center justify-center rounded-3xl bg-[#e9ede7] p-8 sm:p-12">
            <img
              src={bike.coverImage}
              alt={`${bike.name} 示意图`}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="flex aspect-[4/3] items-center justify-center rounded-xl border border-line bg-white p-2"
              >
                <img
                  src={bike.images[index % bike.images.length]}
                  alt={`${bike.name} 细节图 ${index + 1}`}
                  className="h-full w-full object-contain opacity-80"
                />
              </div>
            ))}
          </div>

          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{CATEGORY_LABEL[bike.category]}</Badge>
              <Badge tone="outline">{bike.brand} · {bike.modelCode}</Badge>
              <Badge tone="outline">{campus?.name}</Badge>
              <span className="text-xs text-ink-3">★ {bike.rating.toFixed(1)} · {bike.reviewCount} 条评价</span>
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {bike.name}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-8 text-ink-2">
              {bike.description}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {bike.highlights.map((highlight) => (
                <span
                  key={highlight}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-800"
                >
                  <Check size={13} />
                  {highlight}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Zap, label: '续航里程', value: `${bike.rangeKm} km` },
              { icon: BatteryCharging, label: '电池容量', value: bike.batteryCapacity },
              { icon: Gauge, label: '最高时速', value: `${bike.topSpeedKmh} km/h` },
              { icon: Weight, label: '整车重量', value: `${bike.specs.weightKg} kg` },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.label} className="rounded-2xl border border-line bg-white p-4">
                  <Icon size={17} className="text-brand-600" />
                  <p className="mt-3 text-xs text-ink-3">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{item.value}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">
                {owner?.name.slice(0, 1) ?? '车'}
              </span>
              <div>
                <p className="text-xs text-ink-3">车主信息</p>
                <p className="mt-0.5 text-sm font-medium text-ink">{owner?.name ?? '校园认证车主'}</p>
                <p className="mt-0.5 text-xs text-ink-3">{campus?.name} · 平台认证车主</p>
              </div>
            </div>
            <Badge tone="success">已认证</Badge>
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-ink">详细参数</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-4 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2">
              {[
                ['电机功率', `${bike.specs.motorW} W`],
                ['最大载重', `${bike.specs.maxLoadKg} kg`],
                ['刹车系统', bike.specs.brake],
                ['轮胎规格', bike.specs.tire],
                ['仪表', bike.specs.display],
                ['互联功能', bike.specs.connectivity],
                ['防护等级', bike.specs.ipRating],
                ['可选颜色', bike.colors.join(' / ')],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 border-b border-line/70 pb-3 last:border-0">
                  <dt className="text-sm text-ink-3">{label}</dt>
                  <dd className="text-right text-sm font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-ink">租赁价格</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                ['日租', bike.pricing.dailyCents, '/ 天'],
                ['周租', bike.pricing.weeklyCents, '/ 周'],
                ['月租', bike.pricing.monthlyCents, '/ 月'],
              ].map(([label, cents, suffix]) => (
                <div key={label} className="rounded-2xl border border-line bg-white p-4">
                  <p className="text-xs text-ink-3">{label}</p>
                  <Price cents={Number(cents)} suffix={String(suffix)} tone="brand" />
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-6 text-ink-3">
              系统会自动比较日租、周租、月租组合并选择最低价格；实际费用在预约页实时计算。
              押金 {formatMoney(bike.pricing.depositCents)}，还车或取消后按演示规则退还。
            </p>
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-brand-700">立即预约</p>
                <h2 className="mt-1 text-lg font-semibold text-ink">选择门店与日期</h2>
              </div>
              <button
                type="button"
                onClick={() => handleFavorite(bike)}
                className={`flex size-9 items-center justify-center rounded-full border transition ${
                  isFavorite(bike.id)
                    ? 'border-brand-200 bg-brand-50 text-brand-700'
                    : 'border-line bg-white text-ink-3 hover:text-brand-700'
                }`}
                aria-label={isFavorite(bike.id) ? '取消收藏' : '收藏车型'}
                aria-pressed={isFavorite(bike.id)}
              >
                <Heart size={17} fill={isFavorite(bike.id) ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <Select
                label="取车门店"
                value={pickupStoreId}
                onChange={(event) => {
                  setPickupStoreId(event.target.value)
                  setReturnStoreId(event.target.value)
                }}
                options={state.stores.map((store) => ({
                  value: store.id,
                  label: `${store.name} · ${store.district}`,
                }))}
              />
              <Select
                label="还车门店"
                value={returnStoreId}
                onChange={(event) => setReturnStoreId(event.target.value)}
                hint={
                  pickupStoreId !== returnStoreId
                    ? '异地还车演示费用 ¥20，还车后车辆进入待调度。'
                    : '同店取还，无异地还车费。'
                }
                options={state.stores.map((store) => ({
                  value: store.id,
                  label: `${store.name} · ${store.district}`,
                }))}
              />
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">可租日期</p>
                {rangeValidation.valid ? (
                  <Badge tone={availability?.available ? 'success' : 'danger'}>
                    {availability?.available ? '可租' : '已租满'}
                  </Badge>
                ) : null}
              </div>
              <DateRangeCalendar
                month={calendarMonth}
                onMonthChange={setCalendarMonth}
                range={range}
                onChange={setRange}
                getDayState={getDayState}
                isRangeSelectable={isRangeSelectable}
                onRangeError={(message) => toast({ title: message, tone: 'error' })}
                minDate={today}
              />
            </div>

            {rangeValidation.valid ? (
              <div className="mt-4 rounded-xl bg-warm-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-ink-3">
                      {formatDateRange(range.startDate ?? '', range.endDate ?? '')} ·{' '}
                      {rangeValidation.days} 天
                    </p>
                    <p className="mt-1 text-sm text-ink-2">
                      {state.stores.find((store) => store.id === pickupStoreId)?.name} →{' '}
                      {state.stores.find((store) => store.id === returnStoreId)?.name}
                    </p>
                  </div>
                  {quote ? (
                    <div className="text-right">
                      <p className="text-xs text-ink-3">租金预估</p>
                      <p className="num text-lg font-semibold text-brand-700">
                        {formatMoney(quote.amountDueCents)}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-danger">请选择完整的开始和结束日期。</p>
            )}

            <Button
              className="mt-4"
              fullWidth
              size="lg"
              onClick={handleBook}
              disabled={!isPublished || !rangeValidation.valid || !availability?.available}
              iconRight={<ArrowRight size={17} />}
            >
              {isPublished ? '立即预订' : '暂不可租'}
            </Button>
            <p className="mt-2 text-center text-[11px] text-ink-3">
              押金 {formatMoney(bike.pricing.depositCents)} · 可退
            </p>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-xs text-ink-2">
            <MapPin size={15} className="shrink-0 text-brand-600" />
            取还车均需在门店营业时间内完成
          </div>
        </aside>
      </div>

      {relatedBikes.length > 0 ? (
        <section className="mt-16 border-t border-line pt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                You may also like
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">相关车型</h2>
            </div>
            <ButtonLink to="/bikes" variant="secondary" size="sm">
              查看全部
            </ButtonLink>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedBikes.map((item: BikeModel) => (
              <BikeCard
                key={item.id}
                bike={item}
                detailHref={`/bikes/${item.id}`}
                isFavorite={isFavorite(item.id)}
                onToggleFavorite={handleFavorite}
              />
            ))}
          </div>
        </section>
      ) : null}
    </Container>
  )
}
