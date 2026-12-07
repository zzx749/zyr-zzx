import {
  ArrowRight,
  BadgeCheck,
  Bike,
  CalendarCheck,
  Check,
  ClipboardCheck,
  Handshake,
  KeyRound,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { BrandFilm } from '@/components/brand/BrandFilm'
import { BrandFooter } from '@/components/brand/BrandFooter'
import { BrandHeader } from '@/components/brand/BrandHeader'
import { Accordion } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { MediaFrame } from '@/components/ui/MediaFrame'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { faqs } from '@/data/faqs'
import { usePageMeta } from '@/hooks/usePageMeta'

const trustItems = [
  {
    icon: BadgeCheck,
    title: '学生与车主认证',
    description: '身份资料经过审核，认证状态在车源页公开可见。',
  },
  {
    icon: ShieldCheck,
    title: '车辆资料审核',
    description: '车辆信息与出租状态由校园运营审核后展示。',
  },
  {
    icon: ClipboardCheck,
    title: '订单与交接留痕',
    description: '预约、支付、取还车与交接照片记录在订单里。',
  },
  {
    icon: Handshake,
    title: '纠纷处理机制',
    description: '出现问题可以发起投诉或申请退款，由运营跟进。',
  },
]

const steps = [
  {
    number: '01',
    title: '浏览本校车源',
    description: '按校园、日期和车型查看可租车辆，价格与可租状态写清楚。',
    icon: Bike,
  },
  {
    number: '02',
    title: '选择车辆与时间',
    description: '精确到 30 分钟选择起止时间，系统给出可用套餐与费用。',
    icon: CalendarCheck,
  },
  {
    number: '03',
    title: '提交预约并支付',
    description: '车主接受后完成支付，订单进入待取车状态。',
    icon: Wallet,
  },
  {
    number: '04',
    title: '线下交接与归还',
    description: '双方自行约定地点和时间，交接时留存照片，还车后完成订单。',
    icon: KeyRound,
  },
]

const proofPoints = [
  {
    title: '每一次交接都有照片',
    description: '取车与还车时可上传交接照片，双方与运营都能查看。',
  },
  {
    title: '订单全程有时间线',
    description: '预约、车主确认、支付、取车、还车，每一步都有记录。',
  },
  {
    title: '押金与费用写清楚',
    description: '押金、租金、平台佣金在支付前展示，规则不藏在角落。',
  },
]

const ownerBenefits = [
  '自主设置价格与可租时间',
  '在线处理预约与交接',
  '查看收益、佣金与结算记录',
  '平台提供身份审核与订单留痕',
]

export function LandingPage() {
  usePageMeta({
    title: '绿行 GreenRide｜校园电动车租赁',
    description:
      '校园个人车主发布闲置电动车，学生按校园和日期预约，线上留痕，线下自行交接。',
    image: '/media/brand/hero-bell.webp',
  })

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <BrandHeader />

      <main id="main">
        <section className="relative overflow-hidden">
          <Container className="grid grid-cols-[minmax(0,1fr)] gap-10 pb-14 pt-10 sm:pt-14 lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:py-20">
            <div className="min-w-0">
              <p className="text-sm font-medium text-brand-700">
                校园 C2C 电动车租赁
              </p>
              <h1 className="mt-4 max-w-2xl font-display text-[2.4rem] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[3.25rem] lg:text-[3.75rem]">
                把校园里的车，
                <br />
                交给要出发的人。
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-ink-2 sm:text-lg sm:leading-9">
                个人车主发布闲置电动车，学生按校园和日期预约。
                线上确认、支付与留痕，线下自行交接。
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink
                  to="/bikes"
                  size="lg"
                  iconRight={<ArrowRight size={17} />}
                >
                  浏览车源
                </ButtonLink>
                <ButtonLink to="/owner" variant="secondary" size="lg">
                  成为车主
                </ButtonLink>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
                {['校园认证', '订单留痕', '押金规则清晰'].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check size={14} className="text-brand-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
              <MediaFrame
                src="/media/brand/hero-bell.webp"
                alt="示例场景：校园里停放的自行车与车铃细节"
                ratio="4/5"
                loading="eager"
                fetchPriority="high"
                className="max-h-[34rem] rounded-media lg:max-h-[38rem]"
                imgClassName="object-cover"
                objectPosition="center 45%"
              />
            </div>
          </Container>
        </section>

        <section id="trust" className="border-y border-line bg-white/55">
          <Container className="grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8 lg:py-12">
            {trustItems.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-control bg-brand-50 text-brand-700">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
                    <p className="mt-1 text-sm leading-6 text-ink-2">
                      {item.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </Container>
        </section>

        <section id="how-it-works" className="py-16 sm:py-20">
          <Container>
            <SectionHeading
              variant="brand"
              eyebrow="租赁流程"
              title="四步完成一次校园租赁"
              description="从浏览车源到线下交接，每个环节都在订单里留下记录。"
            />
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon
                return (
                  <div key={step.number} className="border-t border-line pt-5">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-3xl font-semibold text-brand-200">
                        {step.number}
                      </span>
                      <Icon size={20} className="text-brand-600" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-ink-2">
                      {step.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </Container>
        </section>

        <section id="proof" className="bg-brand-900 py-16 text-white sm:py-20">
          <Container className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <MediaFrame
              src="/media/brand/navy-wheel.webp"
              alt="示例场景：校园自行车前轮与车轮细节"
              ratio="4/3"
              className="border border-white/10"
              imgClassName="object-cover"
              objectPosition="center 55%"
            />
            <div>
              <p className="text-sm font-medium text-white/60">交易保障</p>
              <h2 className="mt-3 max-w-lg font-display text-3xl font-semibold leading-tight sm:text-4xl">
                让交易留下记录。
              </h2>
              <p className="mt-4 max-w-xl text-base leading-8 text-white/70">
                平台不经营门店，也不安排现场交接。它负责把身份、车辆、订单和交接过程记录清楚，
                让双方在出现问题时有一份可查的依据。
              </p>
              <ul className="mt-7 space-y-4">
                {proofPoints.map((point) => (
                  <li key={point.title} className="flex gap-3">
                    <Check size={18} className="mt-0.5 shrink-0 text-accent" />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {point.title}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-white/60">
                        {point.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <ButtonLink
                to="/support"
                variant="secondary"
                size="md"
                className="mt-7 border-white/20 bg-transparent text-white hover:bg-white/10"
              >
                查看帮助中心
              </ButtonLink>
            </div>
          </Container>
        </section>

        <section className="py-16 sm:py-20">
          <Container>
            <SectionHeading
              variant="brand"
              eyebrow="品牌影像"
              title="校园出行的日常，正在被拍下来"
              description="品牌片将用真实校园场景讲述车主与租客的交接日常，目前先以静态场景呈现。"
            />
            <BrandFilm
              className="mt-8"
              poster="/media/bikes/bike-c1/pyongyang.webp"
              posterAlt="示例场景：一辆停放在校园路边的电动车"
            />
          </Container>
        </section>

        <section id="owner" className="border-y border-line bg-white/55 py-16 sm:py-20">
          <Container className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <MediaFrame
              src="/media/brand/rear-seat.webp"
              alt="示例场景：城市自行车后座与靠背细节"
              ratio="4/3"
              className="order-2 lg:order-1"
              imgClassName="object-cover"
              objectPosition="center 60%"
            />
            <div className="order-1 lg:order-2">
              <p className="text-sm font-medium text-brand-700">车主招募</p>
              <h2 className="mt-3 max-w-xl font-display text-3xl font-semibold leading-tight sm:text-4xl">
                你的车，也可以成为校园里的共享车源。
              </h2>
              <p className="mt-4 max-w-xl text-base leading-8 text-ink-2">
                发布车辆、设置价格与可租时间，处理预约和交接。
                收益、平台佣金和结算记录都在车主工作台里。
              </p>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {ownerBenefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2 text-sm leading-6 text-ink-2"
                  >
                    <Check size={15} className="mt-1 shrink-0 text-brand-600" />
                    {benefit}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink
                  to="/owner"
                  size="md"
                  iconRight={<ArrowRight size={16} />}
                >
                  发布我的车辆
                </ButtonLink>
                <ButtonLink to="/support" variant="secondary" size="md">
                  了解车主规则
                </ButtonLink>
              </div>
            </div>
          </Container>
        </section>

        <section id="faq" className="py-16 sm:py-20">
          <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionHeading
                variant="brand"
                eyebrow="常见问题"
                title="出发前，你可能想知道"
                description="关于认证、预约、费用与交接的常见问题。"
              />
              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink to="/support" variant="secondary" size="sm">
                  帮助中心
                </ButtonLink>
                <ButtonLink to="/bikes" size="sm">
                  浏览车源
                </ButtonLink>
              </div>
            </div>
            <Accordion
              items={faqs.slice(0, 5).map((faq) => ({
                id: faq.id,
                title: faq.question,
                content: faq.answer,
                meta: faq.category,
              }))}
            />
          </Container>
        </section>

        <section className="pb-16 sm:pb-20">
          <Container>
            <div className="rounded-media bg-brand-800 px-6 py-10 text-white sm:px-10 lg:px-14 lg:py-12">
              <Badge tone="outline" className="border-white/20 bg-white/10 text-white/80">
                校园出行
              </Badge>
              <h2 className="mt-4 max-w-2xl font-display text-3xl font-semibold leading-tight sm:text-4xl">
                下一段校园路程，
                <br />
                从一辆车开始。
              </h2>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink
                  to="/bikes"
                  variant="secondary"
                  size="lg"
                  iconRight={<ArrowRight size={17} />}
                >
                  浏览车源
                </ButtonLink>
                <ButtonLink
                  to="/owner"
                  variant="ghost"
                  size="lg"
                  className="text-white hover:bg-white/10"
                >
                  成为车主
                </ButtonLink>
              </div>
            </div>
          </Container>
        </section>
      </main>

      <BrandFooter />
    </div>
  )
}
