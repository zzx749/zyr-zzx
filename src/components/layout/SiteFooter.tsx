import { Link } from 'react-router-dom'
import { Container } from '@/components/ui/Container'
import { Logo } from '@/components/ui/Logo'
import { useAppData } from '@/features/appData/AppDataContext'

const footerGroups = [
  {
    title: '平台',
    links: [
      { label: '平台首页', to: '/' },
      { label: '找车租车', to: '/bikes' },
      { label: '我要出租', to: '/owner' },
    ],
  },
  {
    title: '支持',
    links: [
      { label: '帮助中心', to: '/support' },
      { label: '租赁服务协议', to: '/terms' },
      { label: '隐私政策', to: '/privacy' },
    ],
  },
  {
    title: '账户',
    links: [
      { label: '个人中心', to: '/account' },
      { label: '我的订单', to: '/account/orders' },
      { label: '消息中心', to: '/messages' },
    ],
  },
]

export function SiteFooter({ variant = 'default' }: { variant?: 'default' | 'brand' }) {
  const { currentUser } = useAppData()

  return (
    <footer className="mt-20 bg-ink text-white">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(3,1fr)] lg:py-16">
        <div>
          <div className="[&_span]:text-white">
            <Logo to={currentUser ? '/app' : '/'} />
          </div>
          <p className="mt-5 max-w-sm text-sm leading-7 text-white/65">
            校园 C2C 电动车租赁交易平台。连接个人车主与租车学生，线上预约与留痕，
            线下自行交接。
          </p>
          <p className="mt-4 text-xs leading-6 text-white/60">
            平台不经营实体门店，不设置统一取还车点，也不安排工作人员现场交接。
          </p>
          {variant === 'brand' ? (
            <p className="mt-4 text-xs leading-6 text-white/60">
              品牌图片为授权示例场景，不代表实际运营校园。
            </p>
          ) : null}
        </div>

        {footerGroups.map((group) => (
          <div key={group.title}>
            <h3 className="text-sm font-medium text-white/90">{group.title}</h3>
            <ul className="mt-4 space-y-3">
              {group.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="inline-flex min-h-11 items-center text-sm text-white/60 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-3 py-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 绿行 GreenRide · 校园电动车租赁</p>
          <p>演示环境 · 支付与押金均为本地模拟</p>
        </Container>
        <Container className="pb-6">
          <p className="text-xs leading-6 text-white/60">
            示例图片来自 Wikimedia Commons 与 Unsplash，
            <Link
              to="/support#credits"
              className="underline underline-offset-2 transition hover:text-white"
            >
              查看授权说明
            </Link>
            。
          </p>
        </Container>
      </div>
    </footer>
  )
}
