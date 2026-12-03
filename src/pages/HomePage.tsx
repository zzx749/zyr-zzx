import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  CalendarDays,
  Check,
  ChevronRight,
  Handshake,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'
import { BikeCard } from '@/components/bike/BikeCard'
import { Accordion } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { Price } from '@/components/ui/Price'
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

const advantages = [
  {
    icon: Users,
    title: '个人车源',
    description: '车辆由校园个人车主自主发布，平台审核资料后展示。',
  },
  {
    icon: CalendarDays,
    title: '灵活租赁',
    description: '按实际需求选择租赁周期，价格与可租时间由车主自主设置。',
  },
  {
    icon: BadgeCheck,
    title: '身份认证',
    description: '核实租客学生身份与车主信息，认证状态在车辆页公开可见。',
  },
  {
    icon: ShieldCheck,
    title: '交易保障',
    description: '线上订单、交接照片和纠纷处理机制，让每一次交易有据可查。',
  },
]

const steps = [
  {
    icon: Bike,
    title: '寻找车辆',
    description: '浏览本校个人车源，查看价格、续航、车况与车主认证信息。',
  },
  {
    icon: CalendarDays,
    title: '在线预约',
    description: '选择车辆和租赁时间，提交订单，并按平台规则完成支付。',
  },
  {
    icon: Handshake,
    title: '线下交接',
    description: '预约成功后，与车主通过订单沟通，自行约定取车地点和时间完成交接。',
  },
]

const ownerBenefits = [
  '闲置车辆可以出租，提高使用效率',
  '自主设置租赁价格与可租时间',
  '在线管理订单，与租客约定交接',
  '查看租赁收益、平台佣金与结算记录',
]

export function HomePage() {
  const { state, currentUser, isFavorite, toggleFavorite } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const now = useMemo(() => new Date(), [])
  const today = todayString(now)

  const [campusId, setCampusId] = useState(
    currentUser?.campusId ?? state.campuses.find((item) => item.status === 'ACTIVE')?.id ?? '',
  )
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(addDaysToDateString(today, 2))
  const [searchError, setSearchError] = useState('')

  const publishedBikes = useMemo(
    () =>
      state.bikes
        .filter(
          (bike) =>
            bike.status === 'ACTIVE' && bike.listingStatus === 'PUBLISHED',
        )
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [state.bikes],
  )

  const campusBikes = publishedBikes.filter(
    (bike) => !campusId || bike.campusId === campusId,
  )
  const featuredBikes = campusBikes.slice(0, 4)
  const latestBikes = [...campusBikes]
    .sort((a, b) => {
      const aTime = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
      const bTime = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
      return bTime - aTime || b.sortOrder - a.sortOrder
    })
    .slice(0, 4)

  const heroBike = campusBikes[0] ?? publishedBikes[0]
  const heroOwner = state.users.find((user) => user.id === heroBike?.ownerId)
  const heroCampus = state.campuses.find((campus) => campus.id === heroBike?.campusId)

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validation = validateRentalRange(startDate, endDate, now)
    if (!validation.valid) {
      setSearchError(validation.message ?? '请选择有效租期')
      return
    }
    setSearchError('')
    const params = new URLSearchParams()
    if (campusId) params.set('campusId', campusId)
    params.set('start', startDate)
    params.set('end', endDate)
    navigate(`/bikes?${params.toString()}`)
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

  const campusOptions = state.campuses
    .filter((campus) => campus.status === 'ACTIVE')
    .map((campus) => ({ value: campus.id, label: campus.name }))

  return (
    <>
      {/* 品牌首屏 */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-28 top-10 size-[30rem] rounded-full border border-brand-100/80"
        />
        <Container className="relative grid grid-cols-[minmax(0,1fr)] gap-10 pb-10 pt-10 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-14">
          <div className="min-w-0">
            <Badge tone="brand" icon={<Sparkles size={12} />}>
              校园 C2C 电动车租赁平台
            </Badge>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              让闲置车辆
              <br />
              流动起来。
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-ink-2">
              连接校园个人车主与租客，让闲置电动车创造价值，让校园出行更加自由。
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/bikes" size="lg" iconRight={<ArrowRight size={17} />}>
                我要租车
              </ButtonLink>
              <ButtonLink to="/owner" variant="secondary" size="lg">
                我要出租
              </ButtonLink>
            </div>

            <div className="mt-8 grid max-w-xl gap-3 text-xs text-ink-2 sm:grid-cols-3">
              {[
                [`${publishedBikes.length} 台`, '个人在租车源'],
                [
                  `${state.campuses.filter((campus) => campus.status === 'ACTIVE').length} 个`,
                  '覆盖校园',
                ],
                ['平台保障', '订单与交接留痕'],
              ].map(([value, label]) => (
                <div key={label} className="rounded-xl border border-line bg-white/60 px-4 py-3">
                  <p className="num text-lg font-semibold text-ink">{value}</p>
                  <p className="mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {heroBike ? (
            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -right-3 top-8 z-10 hidden w-44 rounded-2xl border border-line bg-white p-3 shadow-float sm:block">
                <p className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
                  <BadgeCheck size={13} />
                  个人认证车主
                </p>
                <p className="mt-2 text-xs leading-5 text-ink-2">
                  {heroOwner?.name ?? '校园车主'} · {heroCampus?.shortName ?? '本校'}
                </p>
                <p className="mt-1 text-[11px] leading-5 text-ink-3">
                  线下自行约定取还车
                </p>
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
                    <Badge tone="outline">个人车源</Badge>
                    <span className="text-xs font-medium text-ink-2">
                      ★ {heroBike.rating.toFixed(1)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-semibold text-ink">{heroBike.name}</h2>
                  <p className="mt-1 text-sm leading-6 text-ink-2">
                    {heroBike.rangeKm}km 续航 · {heroBike.batteryCapacity}
                  </p>
                  <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
                    <Price
                      cents={heroBike.pricing.dailyCents}
                      suffix="/ 天起"
                      tone="brand"
                    />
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
          ) : null}
        </Container>

        {/* 校园与租期搜索 */}
        <Container className="relative pb-12">
          <form
            onSubmit={handleSearch}
            className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5"
          >
            <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
              <Select
                label="校园"
                value={campusId}
                onChange={(event) => setCampusId(event.target.value)}
                options={campusOptions}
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
                当前示例：{formatDateRange(startDate, endDate)} · 预约后与车主自行约定取车时间与地点
              </p>
            )}
          </form>
        </Container>
      </section>

      {/* 热门车辆 */}
      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Popular listings"
            title="热门出租车辆"
            description="来自本校个人车主的真实车源，价格与可租日期由车主自主设置。"
            action={
              <ButtonLink to="/bikes" variant="secondary" size="sm" iconRight={<ArrowRight size={14} />}>
                查看全部车辆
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
          {featuredBikes.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-line bg-white py-10 text-center text-sm text-ink-3">
              当前校园还没有已发布的个人车源，欢迎成为第一位车主。
            </p>
          ) : null}
        </Container>
      </section>

      {/* 最新发布 */}
      <section className="border-y border-line/70 bg-white/45 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="New listings"
            title="最新发布车辆"
            description="新上架的校园车源，先到先得。"
            action={
              <ButtonLink to="/bikes" variant="secondary" size="sm" iconRight={<ArrowRight size={14} />}>
                浏览最新车源
              </ButtonLink>
            }
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {latestBikes.map((bike) => (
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

      {/* 平台优势 */}
      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <SectionHeading
                eyebrow="Why GreenRide"
                title="不是租车门店，是校园交易平台"
                description="平台不经营实体门店，也不统一提供车辆。我们提供身份审核、订单记录与交易保障，让车主和租客放心完成每一次交易。"
              />
              <ButtonLink to="/support" variant="secondary" className="mt-5" size="sm">
                了解交易保障
              </ButtonLink>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {advantages.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.title} className="rounded-2xl bg-white p-5">
                    <Icon size={18} className="text-brand-600" />
                    <h3 className="mt-3 text-sm font-semibold text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-6 text-ink-2">{item.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </Container>
      </section>

      {/* 如何运作 */}
      <section className="border-y border-line/70 bg-white/45 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="绿行如何运作"
            description="三步完成一次校园租赁，取还车由车主与租客线下自行约定。"
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon
              return (
                <div key={step.title} className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon size={19} />
                    </span>
                    <span className="num text-xs font-semibold text-ink-3">0{index + 1}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-xs leading-6 text-ink-2">{step.description}</p>
                </div>
              )
            })}
          </div>
          <p className="mt-5 flex items-start gap-2 rounded-xl bg-white px-4 py-3 text-xs leading-6 text-ink-3">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-600" />
            取车和还车由车主与租客双方在线下完成，平台不安排工作人员现场交接，仅提供订单记录、交接确认与照片留存。
          </p>
        </Container>
      </section>

      {/* 车主招募 */}
      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-8 overflow-hidden rounded-3xl bg-brand-800 p-6 text-white lg:grid-cols-[1.1fr_0.9fr] lg:p-10">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">
                Become an owner
              </p>
              <h2 className="mt-3 max-w-md text-3xl font-semibold leading-tight sm:text-4xl">
                把闲置的电动车，
                <br />
                变成校园里的共享车源。
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-white/65">
                上传车辆资料，通过校园运营审核后即可出租。价格、可租时间和订单都由你自主管理。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink to="/owner" variant="secondary" size="lg" iconRight={<ArrowRight size={16} />}>
                  发布我的车辆
                </ButtonLink>
                <ButtonLink to="/support" variant="ghost" size="lg" className="text-white hover:bg-white/10">
                  了解车主规则
                </ButtonLink>
              </div>
            </div>
            <ul className="space-y-3 self-center">
              {ownerBenefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/75"
                >
                  <Check size={15} className="mt-0.5 shrink-0 text-white/60" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* 用户评价 */}
      <section className="border-y border-line/70 bg-white/45 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Campus stories"
            title="他们这样使用绿行"
            description="通勤、周末和短期驻留，校园里的不同出行场景。"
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

      {/* 平台公告 */}
      <section className="py-12">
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
                  )?.title ?? '绿行校园 C2C 租赁服务已上线，欢迎个人车主发布车辆。'}
                </p>
              </div>
            </div>
            <Link
              to="/messages"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline sm:mt-0"
            >
              查看消息
              <ArrowRight size={13} />
            </Link>
          </div>
        </Container>
      </section>

      {/* 帮助中心 */}
      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionHeading
                eyebrow="FAQ"
                title="租车前，你可能想知道"
                description="更多问题可以在帮助中心查看，或联系平台客服。"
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
                下一段校园路程，从一辆车开始。
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/bikes" variant="secondary" size="lg" iconRight={<ArrowRight size={17} />}>
                我要租车
              </ButtonLink>
              <ButtonLink to="/owner" variant="secondary" size="lg" iconLeft={<Wallet size={16} />}>
                我要出租
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
