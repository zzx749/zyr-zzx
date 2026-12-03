import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  CalendarDays,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Logo } from '@/components/ui/Logo'
import { useAppData } from '@/features/appData/AppDataContext'

const features = [
  {
    icon: Bike,
    title: '车辆浏览',
    description: '查看本校个人车主发布的车辆，了解价格、续航、车况和认证状态。',
  },
  {
    icon: CalendarDays,
    title: '灵活预约',
    description: '按 30 分钟选择起止时间，自由选择小时、半日、日、周、月套餐组合。',
  },
  {
    icon: Users,
    title: '车主发布',
    description: '个人车主上传自己的车辆资料，通过校园运营审核后即可发布出租。',
  },
  {
    icon: ClipboardList,
    title: '订单管理',
    description: '跟踪预约申请、车主接受、支付、交接、续租和还车进度。',
  },
  {
    icon: ShieldCheck,
    title: '交易保障',
    description: '订单、交接照片与投诉记录线上留存，为交易过程提供可追溯依据。',
  },
]

const steps = [
  ['01', '车主发布', '个人车主发布自己的车辆，设置价格与可租时间。'],
  ['02', '浏览车辆', '租客按校园浏览车源，查看车况与车主认证信息。'],
  ['03', '提交预约', '选择起止时间和适合的套餐组合，提交预约申请。'],
  ['04', '车主接受', '车主重新核对时间段后接受或拒绝申请。'],
  ['05', '租客支付', '接受后在支付期限内完成支付，订单正式生效。'],
  ['06', '线下交接', '双方自行约定时间和地点，线下完成取还车交接。'],
  ['07', '完成与评价', '车主确认还车后订单完成，租客可以留下评价。'],
]

const principles = [
  {
    icon: Sparkles,
    title: '让闲置车辆流动起来',
    description: '把校园里长期停放的个人电动车，转化为可被使用的出行资源。',
  },
  {
    icon: BadgeCheck,
    title: '让交易更有依据',
    description: '身份认证、车辆审核、订单记录和交接凭证共同构成交易保障。',
  },
  {
    icon: Wallet,
    title: '让车主获得收益',
    description: '车主自主设置价格与时间，平台按交易收取服务佣金。',
  },
]

export function LandingPage() {
  const { state, currentUser } = useAppData()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [])

  const publishedCount = state.bikes.filter(
    (bike) => bike.status === 'ACTIVE' && bike.listingStatus === 'PUBLISHED',
  ).length
  const activeCampusCount = state.campuses.filter(
    (campus) => campus.status === 'ACTIVE',
  ).length

  const enterTarget = currentUser?.roles.includes('ADMIN')
    ? '/admin'
    : currentUser?.roles.includes('OPERATOR')
      ? '/ops'
      : '/app'

  return (
    <div className="min-h-dvh bg-warm-50 text-ink">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-warm-50/90 backdrop-blur-md">
        <Container className="flex h-16 items-center justify-between gap-4 sm:h-[72px]">
          <Logo />
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="产品介绍导航"
          >
            <a
              href="#vision"
              className="rounded-lg px-3.5 py-2 text-sm text-ink-2 transition hover:bg-white hover:text-ink"
            >
              平台理念
            </a>
            <a
              href="#features"
              className="rounded-lg px-3.5 py-2 text-sm text-ink-2 transition hover:bg-white hover:text-ink"
            >
              核心功能
            </a>
            <a
              href="#how-it-works"
              className="rounded-lg px-3.5 py-2 text-sm text-ink-2 transition hover:bg-white hover:text-ink"
            >
              交易模式
            </a>
          </nav>
          <ButtonLink to={enterTarget} size="sm" iconRight={<ArrowRight size={14} />}>
            进入系统
          </ButtonLink>
        </Container>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 top-16 size-[30rem] rounded-full border border-brand-100/70"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -left-40 bottom-0 size-[24rem] rounded-full border border-line/80"
          />
          <Container className="relative grid gap-12 pb-20 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pb-28 lg:pt-24">
            <div className="min-w-0">
              <Badge tone="brand" icon={<Sparkles size={12} />}>
                校园 C2C 电动车租赁平台
              </Badge>
              <h1 className="mt-6 max-w-2xl text-4xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-6xl">
                让校园出行，
                <br />
                更自由一点。
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-ink-2">
                连接校园里的每一位车主与租客，让闲置电动车流动起来，
                让每一次校园出行更加便捷。
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <ButtonLink
                  to={enterTarget}
                  size="lg"
                  iconRight={<ArrowRight size={17} />}
                >
                  进入系统
                </ButtonLink>
                <span className="text-xs leading-6 text-ink-3">
                  校园个人车主 · 线下自行交接 · 平台交易保障
                </span>
              </div>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3 text-sm">
                {[
                  [`${publishedCount} 台`, '在租个人车源'],
                  [`${activeCampusCount} 个`, '覆盖校园'],
                  ['线上留痕', '订单与交接'],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-line bg-white/70 px-4 py-4"
                  >
                    <dt className="num text-lg font-semibold text-ink">{value}</dt>
                    <dd className="mt-1 text-xs text-ink-3">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative mx-auto w-full max-w-[30rem]">
              <div className="relative overflow-hidden rounded-[2.5rem] bg-brand-800 p-5 sm:p-6">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full border border-white/10"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full border border-white/8"
                />
                <div className="relative flex items-center justify-between text-white">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/45">
                      Campus mobility
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-white/85">
                      个人车源 · 车主直租
                    </p>
                  </div>
                  <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-[10px] text-white/60">
                    GREENRIDE
                  </span>
                </div>

                <div className="relative mt-6 rounded-[1.8rem] bg-warm-50 p-5">
                  <div className="flex aspect-[4/3] items-center justify-center rounded-[1.4rem] bg-[#e9ede7] p-6">
                    <img
                      src="/images/bike-placeholder.svg"
                      alt="校园电动车示意图"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-ink-3">校园个人车源</p>
                      <p className="mt-1 text-sm font-semibold text-ink">
                        按需预约 · 线下交接
                      </p>
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-medium text-brand-700">
                      <BadgeCheck size={12} />
                      认证车主
                    </span>
                  </div>
                </div>

                <div className="relative mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-white">
                    <p className="text-[10px] text-white/40">预约方式</p>
                    <p className="mt-1 text-xs text-white/75">30 分钟粒度自由选择</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-white">
                    <p className="text-[10px] text-white/40">交接方式</p>
                    <p className="mt-1 text-xs text-white/75">车主与租客自行约定</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 hidden items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 sm:flex">
                <ShieldCheck size={15} className="text-brand-700" />
                <p className="text-xs text-ink-2">
                  <span className="font-medium text-ink">交易保障</span>
                  <span className="mx-1.5 text-line-strong">·</span>
                  订单与交接记录线上留存
                </p>
              </div>
            </div>
          </Container>
        </section>

        <section id="vision" className="border-y border-line/70 bg-white/45 py-20">
          <Container>
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  Why GreenRide
                </p>
                <h2 className="mt-3 max-w-lg text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                  不是租车门店，
                  <br />
                  是校园里的交易连接。
                </h2>
                <p className="mt-4 max-w-md text-sm leading-7 text-ink-2">
                  绿行不拥有车辆、不设置统一取还车点，也不安排工作人员现场交接。
                  平台负责让个人车主与租客被看见、被认证、被记录。
                </p>
              </div>
              <div className="grid gap-4">
                {principles.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.title}
                      className="flex gap-4 rounded-2xl bg-white p-5"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <Icon size={18} />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-ink">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-6 text-ink-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </Container>
        </section>

        <section id="features" className="py-20">
          <Container>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                Core features
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                为校园交易而生的基础能力
              </h2>
              <p className="mt-4 text-sm leading-7 text-ink-2">
                从车源发布到订单完成，平台提供真实可用的线上能力，
                让车主与租客的每一次交易都有清晰记录。
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon
                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-line bg-white p-6 transition hover:border-brand-200"
                  >
                    <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon size={18} />
                    </span>
                    <h3 className="mt-4 text-sm font-semibold text-ink">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-xs leading-6 text-ink-2">
                      {feature.description}
                    </p>
                  </article>
                )
              })}
              <article className="rounded-2xl bg-brand-800 p-6 text-white">
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                  C2C marketplace
                </p>
                <h3 className="mt-4 text-lg font-semibold leading-snug">
                  车辆属于个人车主，
                  <br />
                  交接由双方自行完成。
                </h3>
                <p className="mt-3 text-xs leading-6 text-white/60">
                  平台提供认证、订单、照片与纠纷处理等交易服务，不经营实体门店。
                </p>
              </article>
            </div>
          </Container>
        </section>

        <section
          id="how-it-works"
          className="border-y border-line/70 bg-white/45 py-20"
        >
          <Container>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  How it works
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  从发布到完成，七步完成一次交易
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-6 text-ink-3">
                取车与还车由车主和租客线下自行约定，平台不提供统一取还车点或现场交接人员。
              </p>
            </div>
            <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(([number, title, description]) => (
                <div key={number} className="rounded-2xl bg-white p-5">
                  <p className="num text-xs font-semibold text-brand-700">
                    {number}
                  </p>
                  <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-ink-2">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        <section className="py-20">
          <Container>
            <div className="overflow-hidden rounded-3xl bg-brand-800 px-6 py-12 text-white sm:px-10 lg:px-14">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/45">
                Ready to ride
              </p>
              <h2 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">
                让每一辆闲置的车，
                <br />
                都成为校园出行的新选择。
              </h2>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <ButtonLink
                  to={enterTarget}
                  variant="secondary"
                  size="lg"
                  iconRight={<ArrowRight size={17} />}
                >
                  进入 GREENRIDE
                </ButtonLink>
                <span className="text-xs text-white/45">
                  登录后进入业务系统，未登录将先完成登录。
                </span>
              </div>
            </div>
          </Container>
        </section>
      </main>

      <footer className="border-t border-line">
        <Container className="flex flex-col gap-3 py-7 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 绿行 GreenRide · 校园 C2C 电动车租赁平台</p>
          <div className="flex flex-wrap gap-4">
            <Link to={enterTarget} className="hover:text-brand-700">
              进入系统
            </Link>
            <Link to="/login" className="hover:text-brand-700">
              登录
            </Link>
            <Link to="/terms" className="hover:text-brand-700">
              服务协议
            </Link>
            <Link to="/privacy" className="hover:text-brand-700">
              隐私政策
            </Link>
          </div>
        </Container>
      </footer>
    </div>
  )
}
