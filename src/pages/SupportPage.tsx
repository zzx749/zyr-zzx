import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  ChevronRight,
  Clock3,
  Mail,
  Phone,
  Bell,
  ShieldCheck,
} from 'lucide-react'
import { Accordion } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { faqs } from '@/data/faqs'
import { MEDIA_CREDITS } from '@/data/mediaCredits'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/cn'

const categories = ['全部', '预订', '取还车', '费用', '订单'] as const
type Category = (typeof categories)[number]

const quickLinks = [
  {
    icon: BookOpen,
    title: '租车指南',
    description: '从选车、预约到取还车的完整流程。',
    to: '/bikes',
  },
  {
    icon: ShieldCheck,
    title: '租赁规则',
    description: '租期、押金、取消、续租与还车说明。',
    to: '/terms',
  },
  {
    icon: Bell,
    title: '消息中心',
    description: '查看订单、认证、取还车和系统通知。',
    to: '/messages',
  },
]

export function SupportPage() {
  usePageMeta({
    title: '帮助中心｜绿行 GreenRide',
    description: '租期、取还车、费用与订单的常见问题。',
  })
  const [category, setCategory] = useState<Category>('全部')

  const filteredFaqs =
    category === '全部'
      ? faqs
      : faqs.filter((faq) => faq.category === category)

  return (
    <Container className="py-10 sm:py-14">
      <div className="border-b border-line pb-8">
        <p className="text-sm font-medium text-brand-700">
          服务支持
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          帮助中心
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-2">
          关于租期、取还车、费用、订单与演示规则，都可以在这里找到答案。
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {quickLinks.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.title}
              to={item.to}
              className="group rounded-2xl border border-line bg-white p-5 transition hover:border-brand-200 hover:shadow-card"
            >
              <Icon size={19} className="text-brand-600" />
              <h2 className="mt-4 text-sm font-semibold text-ink">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-6 text-ink-2">{item.description}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-700">
                查看
                <ChevronRight size={13} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          )
        })}
      </div>

      <section className="mt-12">
        <SectionHeading
          eyebrow="FAQ"
          title="常见问题"
          description="先按分类筛选，再展开查看具体说明。"
        />
        <div className="mt-5 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                category === item
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-line bg-white text-ink-2 hover:border-brand-200',
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <Accordion
          className="mt-5"
          items={filteredFaqs.map((faq) => ({
            id: faq.id,
            title: faq.question,
            content: faq.answer,
            meta: faq.category,
          }))}
        />
      </section>

      <section id="contact" className="mt-12 scroll-mt-24">
        <div className="grid gap-6 rounded-3xl bg-brand-800 p-6 text-white sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <Badge tone="brand" className="bg-white/10 text-white">
              联系客服
            </Badge>
            <h2 className="mt-4 text-2xl font-semibold">还有问题？直接联系我们。</h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-white/65">
              演示项目不提供真实在线客服。正式产品中，客服会根据订单号协助处理线下交接、
              续租、投诉与退款问题。
            </p>
            <div className="mt-6 flex flex-wrap gap-4 text-sm">
              <a
                href="tel:400-000-0000"
                className="inline-flex items-center gap-2 text-white/85 hover:text-white"
              >
                <Phone size={16} />
                400-000-0000
              </a>
              <a
                href="mailto:support@greenride.local"
                className="inline-flex items-center gap-2 text-white/85 hover:text-white"
              >
                <Mail size={16} />
                support@greenride.local
              </a>
              <span className="inline-flex items-center gap-2 text-white/60">
                <Clock3 size={16} />
                09:00–21:00
              </span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/8 p-5">
            <p className="text-sm font-medium">订单问题更快处理</p>
            <p className="mt-2 text-xs leading-6 text-white/60">
              联系时请准备订单号、注册手机号和订单交接记录。订单中心可以查看完整状态与时间线。
            </p>
            <ButtonLink to="/account/orders" variant="secondary" size="sm" className="mt-4">
              查看我的订单
            </ButtonLink>
          </div>
        </div>
      </section>

      <section id="credits" className="mt-12 scroll-mt-24 border-t border-line pt-8">
        <h2 className="text-xl font-semibold text-ink">示例图片授权</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">
          以下图片均为授权示例素材，用于演示页面；不代表车主实拍或实际运营校园。
          完整记录同时保存在 <code className="text-xs">public/media/licenses.json</code>。
        </p>
        <ul className="mt-4 grid gap-3 text-sm text-ink-2 sm:grid-cols-2">
          {MEDIA_CREDITS.map((credit) => (
            <li key={credit.id} className="rounded-card border border-line bg-white p-4">
              <p className="font-medium text-ink">{credit.title}</p>
              <p className="mt-1 text-xs text-ink-3">
                {credit.author} ·{' '}
                <a
                  href={credit.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand-700 underline underline-offset-2"
                >
                  {credit.license}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-8 text-xs text-ink-3">
        也可以查看
        <Link to="/terms" className="mx-1 text-brand-700 hover:underline">
          租赁服务协议
        </Link>
        和
        <Link to="/privacy" className="mx-1 text-brand-700 hover:underline">
          隐私政策
        </Link>
        。
      </p>
    </Container>
  )
}
