import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react'
import { BikeCard } from '@/components/bike/BikeCard'
import { StoreCard } from '@/components/store/StoreCard'
import { Accordion } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { faqs } from '@/data/faqs'
import { reviews } from '@/data/reviews'
import {
  addDaysToDateString,
  formatDateRange,
  todayString,
  validateRentalRange,
} from '@/domain/dates'
import type { BikeModel } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

const rentalSteps = [
  {
    icon: Bike,
    title: '选一辆合适的车',
    description: '按通勤、折叠、长续航或复古分类浏览，查看参数与价格。',
  },
  {
    icon: CalendarDays,
    title: '选租期与校园',
    description: '日租、周租、月租自动匹配最低价，选择校园取车点。',
  },
  {
    icon: ShieldCheck,
    title: '在线预约并支付',
    description: '确认租车人与费用，支付后等待车主确认。',
  },
  {
    icon: Check,
    title: '到店取车，轻松骑行',
    description: '按预约时间到店取车，还车后押金模拟退还。',
  },
]

const advantages = [
  {
    icon: BadgeCheck,
    title: '车辆整备',
    description: '每台车在取车前完成基础检查与清洁，车况信息透明。',
  },
  {
    icon: Ticket,
    title: '透明计价',
    description: '日/周/月自动匹配最低组合，费用明细逐项展示。',
  },
  {
    icon: Clock3,
    title: '灵活周期',
    description: '从 1 天到 90 天，短途出行或长期通勤都能覆盖。',
  },
  {
    icon: ShieldCheck,
    title: '押金可退',
    description: '押金单独展示，还车或取消后按演示规则退还。',
  },
]

export function HomePage() {
  const { state, currentUser, isFavorite, toggleFavorite } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const now = useMemo(() => new Date(), [])
  const today = todayString(now)

  const [campusId, setCampusId] = useState(currentUser?.campusId ?? state.campuses[0]?.id ?? '')
  const [storeId, setStoreId] = useState(
    state.stores.find((store) => store.campusId === (currentUser?.campusId ?? state.campuses[0]?.id))?.id ??
      state.stores[0]?.id ??
      '',
  )
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(addDaysToDateString(today, 4))
  const [searchError, setSearchError] = useState('')
  const searchRangeLabel =
    startDate && endDate
      ? formatDateRange(startDate, endDate)
      : '请选择完整日期'

  const featuredBikes = state.bikes
    .filter(
      (bike) =>
        bike.status === 'ACTIVE' &&
        bike.listingStatus === 'PUBLISHED' &&
        (!campusId || bike.campusId === campusId),
    )
    .slice(0, 4)

  const heroBike = featuredBikes[0] ?? state.bikes[0]

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validation = validateRentalRange(startDate, endDate, now)
    if (!storeId) {
      setSearchError('请选择取车门店')
      return
    }
    if (!validation.valid) {
      setSearchError(validation.message ?? '请选择有效租期')
      return
    }
    setSearchError('')
    navigate(
      `/bikes?campusId=${encodeURIComponent(campusId)}&pickupStore=${encodeURIComponent(storeId)}&start=${startDate}&end=${endDate}`,
    )
  }

  const handleFavorite = (bike: BikeModel) => {
    const result = toggleFavorite(bike.id)
    if (result === 'auth-required') {
      toast({ title: '请先登录后收藏', tone: 'info' })
      navigate(`/login?redirect=${encodeURIComponent('/')}`)
      return
    }
    toast({
      title: result === 'added' ? '已加入收藏' : '已取消收藏',
      description: bike.name,
      tone: 'success',
    })
  }

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-28 top-10 size-[30rem] rounded-full border border-brand-100/80"
        />
        <Container className="relative grid grid-cols-[minmax(0,1fr)] gap-10 pb-12 pt-10 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-16">
          <div className="min-w-0">
            <Badge tone="brand" icon={<Sparkles size={12} />}>
              城市电动自行车租赁
            </Badge>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              城市很大，
              <br />
              骑近一点。
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-ink-2">
              日租、周租、月租灵活选择。线上选车预约，校园取还，费用明细透明，
              押金还车后可退。
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/bikes" size="lg" iconRight={<ArrowRight size={17} />}>
                立即租车
              </ButtonLink>
              <ButtonLink to="/support" variant="secondary" size="lg">
                了解租车流程
              </ButtonLink>
            </div>

            <div className="mt-8 grid max-w-xl gap-3 text-xs text-ink-2 sm:grid-cols-3">
              {[
                [`${state.bikes.filter((bike) => bike.listingStatus === 'PUBLISHED').length} 款`, '在租车型'],
                [`${state.campuses.filter((campus) => campus.status === 'ACTIVE').length} 个`, '运营校园'],
                ['90 天', '最长租期'],
              ].map(([value, label]) => (
                <div key={label} className="rounded-xl border border-line bg-white/60 px-4 py-3">
                  <p className="num text-lg font-semibold text-ink">{value}</p>
                  <p className="mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -right-3 top-8 z-10 hidden w-40 rounded-2xl border border-line bg-white p-3 shadow-float sm:block">
              <p className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
                <Sparkles size={13} />
                自动最优套餐
              </p>
              <p className="mt-2 text-xs leading-5 text-ink-2">10 天 = 1 周 + 3 天</p>
              <p className="num mt-1 text-lg font-semibold text-ink">省 ¥84</p>
            </div>

            <div className="rounded-[2rem] border border-line bg-white p-3 shadow-card">
              <div className="flex aspect-[4/3] items-center justify-center rounded-[1.5rem] bg-[#e9ede7] p-6">
                <img
                  src={heroBike.coverImage}
                  alt={`${heroBike.name} 示意图`}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <Badge tone="outline">城市通勤</Badge>
                  <span className="text-xs font-medium text-ink-2">
                    ★ {heroBike.rating.toFixed(1)}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-ink">
                  {heroBike.name}
                </h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  {heroBike.rangeKm}km 续航 · {heroBike.batteryCapacity}
                </p>
                <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
                  <p className="text-brand-700">
                    <span className="num text-2xl font-semibold">¥59</span>
                    <span className="ml-1 text-xs text-ink-3">/ 天起</span>
                  </p>
                  <Link
                    to={`/bikes/${heroBike.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
                  >
                    查看详情
                    <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Container>

        <Container className="relative pb-12">
          <form
            onSubmit={handleSearch}
            className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5"
          >
            <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr_1fr_1fr_auto] lg:items-end">
              <Select
                label="校园"
                value={campusId}
                onChange={(event) => {
                  const next = event.target.value
                  setCampusId(next)
                  const firstStore = state.stores.find((store) => store.campusId === next)
                  if (firstStore) setStoreId(firstStore.id)
                }}
                options={state.campuses.filter((campus) => campus.status === 'ACTIVE').map((campus) => ({
                  value: campus.id,
                  label: campus.name,
                }))}
              />
              <Select
                label="取车门店"
                value={storeId}
                onChange={(event) => setStoreId(event.target.value)}
                options={state.stores
                  .filter((store) => !campusId || store.campusId === campusId)
                  .map((store) => ({
                    value: store.id,
                    label: `${store.name} · ${store.district}`,
                  }))}
              />
              <Input
                label="开始日期"
                type="date"
                min={today}
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
              <Input
                label="结束日期"
                type="date"
                min={startDate || today}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
              <Button type="submit" size="lg" iconRight={<ArrowRight size={16} />}>
                查找车辆
              </Button>
            </div>
            {searchError ? (
              <p className="mt-3 text-xs text-danger">{searchError}</p>
            ) : (
              <p className="mt-3 text-xs text-ink-3">
                当前示例：{searchRangeLabel}，选择门店后查看可租车辆。
              </p>
            )}
          </form>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Popular bikes"
            title="热门车型"
            description="从轻便折叠到长续航，按你的城市生活半径选一辆。"
            action={
              <ButtonLink to="/bikes" variant="secondary" size="sm" iconRight={<ArrowRight size={14} />}>
                查看全部车型
              </ButtonLink>
            }
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredBikes.map((bike) => (
              <BikeCard
                key={bike.id}
                bike={bike}
                detailHref={`/bikes/${bike.id}`}
                isFavorite={isFavorite(bike.id)}
                onToggleFavorite={handleFavorite}
              />
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-line/70 bg-white/45 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="从选车到还车，只要四步"
            description="所有流程线上完成，到店只需核对信息、取车出发。"
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {rentalSteps.map((step, index) => {
              const Icon = step.icon
              return (
                <div key={step.title} className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon size={19} />
                    </span>
                    <span className="num text-xs font-semibold text-ink-3">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-xs leading-6 text-ink-2">{step.description}</p>
                </div>
              )
            })}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <SectionHeading
                eyebrow="Why GreenRide"
                title="不是卖车，是把车借给你"
                description="按需用车，少一点购买压力，多一点城市自由。"
              />
              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {advantages.map((item) => {
                  const Icon = item.icon
                  return (
                    <div key={item.title} className="rounded-2xl bg-white p-5">
                      <Icon size={18} className="text-brand-600" />
                      <h3 className="mt-3 text-sm font-semibold text-ink">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-6 text-ink-2">
                        {item.description}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-3xl bg-brand-800 p-6 text-white sm:p-8">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">
                City rides
              </p>
              <h2 className="mt-3 max-w-md text-3xl font-semibold leading-tight">
                把通勤、周末和临时出行，
                <br />
                都交给一辆合适的车。
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-white/65">
                校园取车点覆盖东湖、南山等校区。支持不同取车点取还，
                还车后车辆进入待调度状态。
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/bikes" variant="secondary" size="sm">
                  选车
                </ButtonLink>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-y border-line/70 bg-white/45 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Campus pickup"
            title="校园取车点"
            description="取还车集中在校园及周边，营业时间覆盖早晚通勤。"
            action={
              <ButtonLink to="/bikes" variant="secondary" size="sm">
                按校园选车
              </ButtonLink>
            }
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {state.stores.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-line/70 bg-white/45 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Riders"
            title="他们这样使用绿行"
            description="通勤、周末、短期驻留，不同场景都能找到合适的租期。"
          />
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {reviews.map((review) => (
              <blockquote key={review.id} className="surface-card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">
                    {review.name.slice(0, 1)}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink">{review.name}</p>
                    <p className="text-xs text-ink-3">{review.scene}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-7 text-ink-2">“{review.content}”</p>
                <p className="mt-4 text-xs text-rating">{'★'.repeat(review.rating)}</p>
              </blockquote>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-16">
        <Container>
          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5 sm:flex sm:items-center sm:justify-between sm:gap-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700">
                <Megaphone size={17} />
              </span>
              <div>
                <p className="text-xs font-medium text-brand-700">平台公告</p>
                <p className="mt-1 text-sm text-ink">
                  {state.announcements.find(
                    (item) => !item.campusId || item.campusId === campusId,
                  )?.title ?? '东湖大学校园租赁服务已上线。'}
                </p>
              </div>
            </div>
            <Link to="/messages" className="mt-3 text-xs font-medium text-brand-700 hover:underline sm:mt-0">
              查看消息
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionHeading
                eyebrow="FAQ"
                title="租车前，你可能想知道"
                description="更多问题可以在帮助中心查看，或联系客服。"
              />
              <ButtonLink to="/support" variant="secondary" className="mt-5" size="sm">
                帮助中心
              </ButtonLink>
            </div>
            <Accordion
              items={faqs.slice(0, 4).map((faq) => ({
                id: faq.id,
                title: faq.question,
                content: faq.answer,
                meta: faq.category,
              }))}
              defaultOpenId="faq-days"
            />
          </div>
        </Container>
      </section>

      <section className="pb-16">
        <Container>
          <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-brand-600 px-6 py-8 text-white sm:flex-row sm:items-center sm:px-10">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/55">
                Ready to ride
              </p>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
                下一段城市路程，从一辆车开始。
              </h2>
            </div>
            <ButtonLink
              to="/bikes"
              variant="secondary"
              size="lg"
              iconRight={<ArrowRight size={17} />}
            >
              立即选车
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  )
}
