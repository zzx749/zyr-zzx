import { Link } from 'react-router-dom'
import { Container } from '@/components/ui/Container'
import { Logo } from '@/components/ui/Logo'
import { useAppData } from '@/features/appData/AppDataContext'

const footerGroups = [
  {
    title: '租车',
    links: [
      { label: '找车租车', to: '/bikes' },
      { label: '我的订单', to: '/account/orders' },
      { label: '消息中心', to: '/messages' },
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
      { label: '身份认证', to: '/verification' },
      { label: '车主中心', to: '/owner' },
    ],
  },
]

export function SiteFooter() {
  const { currentUser } = useAppData()

  return (
    <footer className="mt-20 bg-ink text-white">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)] lg:py-16">
        <div>
          <div className="[&_span]:text-white">
            <Logo to={currentUser ? '/app' : '/'} />
          </div>
          <p className="mt-5 max-w-xs text-sm leading-7 text-white/60">
            校园 C2C 电动车租赁交易平台。连接个人车主与租客，线上预约，线下自行交接，
            平台提供身份核验、订单记录与交易保障。
          </p>
          <p className="mt-6 text-xs text-white/40">
            本地前端演示项目 · 模拟支付 · 不含真实资金交易
          </p>
        </div>

        {footerGroups.map((group) => (
          <div key={group.title}>
            <h3 className="text-sm font-semibold text-white/90">{group.title}</h3>
            <ul className="mt-4 space-y-3">
              {group.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-sm text-white/55 transition hover:text-white"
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
        <Container className="flex flex-col gap-2 py-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 绿行 GreenRide</p>
          <p>演示环境 · 所有订单与支付均为本地模拟</p>
        </Container>
      </div>
    </footer>
  )
}
