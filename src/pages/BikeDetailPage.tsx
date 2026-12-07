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
import { SourceBadge } from '@/components/bike/SourceBadge'
import {
  DateRangeCalendar,
  type CalendarRange,
} from '@/components/booking/DateRangeCalendar'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { MediaFrame } from '@/components/ui/MediaFrame'
import { Price } from '@/components/ui/Price'
import { useToast } from '@/components/ui/Toast'
import { CATEGORY_LABEL } from '@/data/bikes'
import { resolveBikeMedia } from '@/data/bikeMedia'
import {
  checkAvailability,
  getDayAvailability,
  isDateWithinListing,
  isRangeWithinListing,
} from '@/domain/availability'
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
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/cn'

export function BikeDetailPage() {
  const { bikeId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { state, currentUser, isFavorite, toggleFavorite } = useAppData()
  const { toast } = useToast()
  const now = useMemo(() => new Date(), [])
  const today = todayString(now)

  const bike = state.bikes.find((item) => item.id === bikeId)
  const [range, setRange] = useState<CalendarRange>(() => ({
    startDate: searchParams.get('start') ?? today,
    endDate: searchParams.get('end') ?? addDaysToDateString(today, 2),
  }))
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(now))
  const [activeImage, setActiveImage] = useState(0)

  usePageMeta({
    title: bike ? `${bike.name}｜绿行 GreenRide` : '车辆详情｜绿行 GreenRide',
    description:
      bike?.description ??
      '查看校园电动车参数、可租日期、价格与车主认证信息。',
  })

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

  const media = resolveBikeMedia(bike)
  const gallery = media.images
  const current = gallery[Math.min(activeImage, gallery.length - 1)] ?? gallery[0]

  const rangeValidation = validateRentalRange(
    range.startDate ?? '',
    range.endDate ?? '',
    now,
  )

  const withinOwnerWindow =
    rangeValidation.valid &&
    isRangeWithinListing(bike, range.startDate ?? '', range.endDate ?? '') &&
    rangeValidation.days >= bike.minRentalDays &&
    rangeValidation.days <= bike.maxRentalDays

  const availability =
    rangeValidation.valid && withinOwnerWindow
      ? checkAvailability({
          modelId: bike.id,
          startDate: range.startDate ?? '',
          endDate: range.endDate ?? '',
          units: state.units,
          orders: state.orders,
          seedReservations: state.seedReservations,
          now,
        })
      : null

  const quote = withinOwnerWindow
    ? calculateQuote({
        bike,
        rentalDays: rangeValidation.days,
        insuranceSelected: false,
        isOneWay: false,
        coupon: null,
        now,
      })
    : null

  const getDayState = (date: string) => {
    if (!isDateWithinListing(bike, date)) return 'UNAVAILABLE'
    return getDayAvailability({
      date,
      modelId: bike.id,
      units: state.units,
      orders: state.orders,
      seedReservations: state.seedReservations,
      now,
    }).status
  }

  const isRangeSelectable = (startDate: string, endDate: string) => {
    const validation = validateRentalRange(startDate, endDate, now)
    if (!validation.valid) return false
    if (
      validation.days < bike.minRentalDays ||
      validation.days > bike.maxRentalDays ||
      !isRangeWithinListing(bike, startDate, endDate)
    ) {
      return false
    }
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
        description: '请更换日期后再试。',
        tone: 'error',
      })
      return
    }

    const params = new URLSearchParams({
      start: range.startDate ?? '',
      end: range.endDate ?? '',
    })
    navigate(`/booking/${bike.id}?${params.toString()}`)
  }

  const owner = state.users.find((item) => item.id === bike.ownerId)
  const campus = state.campuses.find((item) => item.id === bike.campusId)
  const isPublished = bike.listingStatus === 'PUBLISHED'
  const canBook = isPublished && rangeValidation.valid && Boolean(availability?.available)

  const relatedBikes = state.bikes
    .filter(
      (item) =>
        item.id !== bike.id &&
        item.status === 'ACTIVE' &&
        item.category === bike.category,
    )
    .slice(0, 3)

  return (
    <Container className="py-8 pb-28 sm:py-12 lg:pb-12">
      <nav className="flex items-center gap-1.5 text-xs text-ink-3" aria-label="面包屑">
        <Link to={currentUser ? '/app' : '/'} className="hover:text-ink">
          首页
        </Link>
        <ChevronRight size={12} />
        <Link to="/bikes" className="hover:text-ink">
          租车
        </Link>
        <ChevronRight size={12} />
        <span className="text-ink-2">{bike.name}</span>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div className="min-w-0">
          <div className="relative">
            <MediaFrame
              src={current.src}
              alt={current.alt}
              ratio="4/3"
              loading="eager"
              fetchPriority="high"
              className="rounded-media"
              imgClassName="object-cover"
              objectPosition="center 55%"
            />
            <div className="absolute left-3 top-3">
              <SourceBadge kind={media.kind} />
            </div>
          </div>

          {gallery.length > 1 ? (
            <div
              className={
                gallery.length >= 4
                  ? 'mt-3 grid grid-cols-4 gap-2 sm:gap-3'
                  : 'mt-3 grid max-w-md grid-cols-3 gap-2 sm:gap-3'
              }
            >
              {gallery.slice(0, 4).map((image, index) => (
                <button
                  key={`${image.src}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    'overflow-hidden rounded-control border bg-white p-0 transition',
                    index === Math.min(activeImage, gallery.length - 1)
                      ? 'border-brand-500 ring-1 ring-brand-500/30'
                      : 'border-line hover:border-brand-300',
                  )}
                  aria-label={`查看图片 ${index + 1}`}
                  aria-pressed={index === activeImage}
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{CATEGORY_LABEL[bike.category]}</Badge>
            <Badge tone="outline">
              {bike.brand} · {bike.modelCode}
            </Badge>
            <Badge tone="outline">{campus?.name}</Badge>
            <span className="text-xs text-ink-3">
              ★ {bike.rating.toFixed(1)} · {bike.reviewCount} 条评价
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.5rem]">
            {bike.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-8 text-ink-2">
            {bike.description}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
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

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Zap, label: '续航里程', value: `${bike.rangeKm} km` },
              { icon: BatteryCharging, label: '电池容量', value: bike.batteryCapacity },
              { icon: Gauge, label: '最高时速', value: `${bike.topSpeedKmh} km/h` },
              { icon: Weight, label: '整车重量', value: `${bike.specs.weightKg} kg` },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.label} className="rounded-card border border-line bg-white p-4">
                  <Icon size={17} className="text-brand-600" />
                  <p className="mt-3 text-xs text-ink-3">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{item.value}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-6 rounded-card border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">
                  {owner?.name?.slice(0, 1) ?? '车'}
                </span>
                <div>
                  <p className="text-xs text-ink-3">车主信息</p>
                  <p className="mt-0.5 text-sm font-medium text-ink">
                    {owner?.name ?? '校园认证车主'}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-3">
                    {campus?.name} · 个人认证车主 · 线下自行交接
                  </p>
                </div>
              </div>
              <Badge
                tone={owner?.ownerVerification.status === 'APPROVED' ? 'success' : 'warning'}
                dot
              >
                {owner?.ownerVerification.status === 'APPROVED' ? '已认证' : '认证待审核'}
              </Badge>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-semibold text-ink">详细参数</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2">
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
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 border-b border-line/70 pb-3 last:border-0"
                >
                  <dt className="text-sm text-ink-3">{label}</dt>
                  <dd className="text-right text-sm font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <aside className="min-w-0 space-y-4">
          <div className="rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-brand-700">立即预约</p>
                <p className="mt-1 text-base font-semibold text-ink">{bike.name}</p>
                <p className="mt-0.5 text-xs text-ink-3">选择租期</p>
              </div>
              <button
                type="button"
                onClick={() => handleFavorite(bike)}
                className={cn(
                  'flex size-11 items-center justify-center rounded-full border transition',
                  isFavorite(bike.id)
                    ? 'border-brand-200 bg-brand-50 text-brand-700'
                    : 'border-line bg-white text-ink-3 hover:text-brand-700',
                )}
                aria-label={isFavorite(bike.id) ? '取消收藏' : '收藏车型'}
                aria-pressed={isFavorite(bike.id)}
              >
                <Heart size={17} fill={isFavorite(bike.id) ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="mt-4 flex items-end justify-between gap-3 border-b border-line pb-4">
              <div>
                <Price
                  cents={bike.pricing.dailyCents}
                  suffix="/ 天起"
                  size="lg"
                  tone="brand"
                />
                <p className="mt-1 text-xs text-ink-3">
                  周租 ¥{Math.round(bike.pricing.weeklyCents / 100)} · 押金 ¥
                  {Math.round(bike.pricing.depositCents / 100)} 可退
                </p>
              </div>
              {rangeValidation.valid ? (
                <Badge
                  tone={availability?.available ? 'success' : 'danger'}
                  dot
                >
                  {availability?.available ? '该时段可租' : '该时段已租满'}
                </Badge>
              ) : (
                <Badge tone="warning" dot>
                  待选日期
                </Badge>
              )}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                {owner?.name?.slice(0, 1) ?? '车'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  {owner?.name ?? '校园认证车主'}
                  {owner?.ownerVerification.status === 'APPROVED' ? (
                    <span className="ml-1.5 text-xs font-normal text-brand-700">
                      已认证
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 truncate text-xs text-ink-3">
                  {campus?.name} · 线下自行交接
                </p>
              </div>
            </div>

            <Button
              className="mt-4 hidden lg:inline-flex"
              fullWidth
              size="lg"
              onClick={handleBook}
              disabled={!canBook}
              iconRight={<ArrowRight size={17} />}
            >
              {isPublished ? '立即预订' : '暂不可租'}
            </Button>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">可租日期</p>
                {rangeValidation.valid ? (
                  <span className="text-xs text-ink-3">
                    {formatDateRange(range.startDate ?? '', range.endDate ?? '')} ·{' '}
                    {rangeValidation.days} 天
                  </span>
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
              <div className="mt-4 rounded-control bg-warm-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-ink-3">
                      租金预估 · 不含押金
                    </p>
                    <p className="mt-1 text-sm text-ink-2">
                      线下与车主自行约定取还车地点
                    </p>
                  </div>
                  {quote ? (
                    <p className="num text-lg font-semibold text-brand-700">
                      {formatMoney(quote.amountDueCents)}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-danger">请选择完整的开始和结束日期。</p>
            )}


            {media.kind === 'STOCK' ? (
              <p className="mt-3 text-center text-xs leading-5 text-ink-3">
                当前为授权示例车辆图片，非车主实拍；车主上传后会自动替换。
              </p>
            ) : null}
          </div>

          <div className="flex items-start gap-2 rounded-card border border-line bg-white px-4 py-3 text-xs leading-5 text-ink-2">
            <MapPin size={15} className="mt-0.5 shrink-0 text-brand-600" />
            取还车由租客与车主在线下自行约定，平台不设统一取还车点，也不安排工作人员现场交接。
          </div>
        </aside>
      </div>

      <div className="mt-10 border-t border-line pt-8">
        <h2 className="text-xl font-semibold text-ink">车主定价</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ...(bike.pricing.hourlyCents
              ? [['小时租', bike.pricing.hourlyCents, '/ 小时']]
              : []),
            ...(bike.pricing.halfDayCents
              ? [['半日租', bike.pricing.halfDayCents, '/ 半日']]
              : []),
            ['日租', bike.pricing.dailyCents, '/ 天'],
            ['周租', bike.pricing.weeklyCents, '/ 周'],
            ['月租', bike.pricing.monthlyCents, '/ 月'],
          ].map(([label, cents, suffix]) => (
            <div key={String(label)} className="rounded-card border border-line bg-white p-4">
              <p className="text-xs text-ink-3">{label}</p>
              <Price cents={Number(cents)} suffix={String(suffix)} tone="brand" />
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm leading-7 text-ink-3">
          租赁天数受车主设置的最短 {bike.minRentalDays} 天、最长 {bike.maxRentalDays} 天限制。
          系统会自动比较日租、周租、月租组合并选择最低价格；押金{' '}
          {formatMoney(bike.pricing.depositCents)}，还车或取消后按平台规则退还。
        </p>
      </div>

      {relatedBikes.length > 0 ? (
        <section className="mt-12 border-t border-line pt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-brand-700">相关车型</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
                你还可以看看
              </h2>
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

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-ink-3">{bike.name}</p>
            <p className="num text-lg font-semibold text-brand-700">
              {formatMoney(bike.pricing.dailyCents)}
              <span className="ml-0.5 text-xs font-normal text-ink-3">/ 天起</span>
            </p>
          </div>
          <Button
            onClick={handleBook}
            disabled={!canBook}
            iconRight={<ArrowRight size={16} />}
          >
            {isPublished ? '立即预订' : '暂不可租'}
          </Button>
        </div>
      </div>
    </Container>
  )
}
