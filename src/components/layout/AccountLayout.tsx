import {
  ClipboardList,
  Heart,
  LifeBuoy,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Store,
  UserRound,
} from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/cn'

const accountNav = [
  { to: '/account', label: '个人中心', icon: UserRound },
  { to: '/account/orders', label: '我的订单', icon: ClipboardList },
  { to: '/account/orders?status=IN_USE', label: '当前租赁', icon: Store },
  { to: '/messages', label: '消息中心', icon: MessageSquare },
  { to: '/verification', label: '身份认证', icon: ShieldCheck },
  { to: '/account/profile', label: '个人资料', icon: UserRound },
  { to: '/account/favorites', label: '我的收藏', icon: Heart },
  { to: '/owner', label: '车主中心', icon: Store },
  { to: '/support', label: '帮助与客服', icon: LifeBuoy },
]

export function AccountLayout() {
  const { currentUser, logout, getUserOrders } = useAppData()
  const { toast } = useToast()
  const { pathname, search } = useLocation()
  const orders = getUserOrders()
  const status = new URLSearchParams(search).get('status')
  const accountTitle = pathname.startsWith('/account/orders/')
    ? '订单详情'
    : pathname === '/account/orders'
      ? '我的订单'
      : pathname === '/account/profile'
        ? '个人资料'
        : pathname === '/account/favorites'
          ? '我的收藏'
          : '个人中心'
  usePageMeta({
    title: `${accountTitle}｜绿行 GreenRide`,
    description: '绿行个人中心：订单、认证、收藏与账号资料。',
  })

  if (!currentUser) return null

  const isActive = (to: string) => {
    if (to === '/account/orders?status=IN_USE') {
      return pathname === '/account/orders' && status === 'IN_USE'
    }
    if (to === '/account/orders') {
      if (pathname !== '/account/orders' && !pathname.startsWith('/account/orders/')) {
        return false
      }
      return !(pathname === '/account/orders' && status === 'IN_USE')
    }
    if (to === '/account') return pathname === '/account'
    return pathname === to || pathname.startsWith(`${to}/`)
  }

  const handleLogout = () => {
    logout()
    toast({ title: '已退出登录', tone: 'info' })
    window.location.replace('/')
  }

  return (
    <Container className="py-8 sm:py-12">
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="h-fit rounded-card border border-line bg-white p-4 lg:sticky lg:top-24">
          <div className="flex items-center gap-3 border-b border-line px-2 pb-4">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold text-brand-700">
              {currentUser.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                {currentUser.name}
              </p>
              <p className="mt-0.5 text-xs text-ink-3">{currentUser.phone}</p>
            </div>
          </div>

          <nav
            className="mt-3 grid grid-cols-2 gap-1 lg:block lg:space-y-1"
            aria-label="个人中心导航"
          >
            {accountNav.map((item) => {
              const Icon = item.icon
              const active = isActive(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-2.5 rounded-control px-3 py-2.5 text-sm transition',
                    active
                      ? 'bg-brand-50 font-medium text-brand-800'
                      : 'text-ink-2 hover:bg-warm-50 hover:text-ink',
                  )}
                >
                  <Icon size={16} />
                  <span className="flex-1">{item.label}</span>
                  {item.to === '/account/orders' && orders.length > 0 ? (
                    <span className="rounded-full bg-warm-100 px-1.5 py-0.5 text-xs text-ink-2">
                      {orders.length}
                    </span>
                  ) : null}
                </Link>
              )
            })}
          </nav>

          <div className="mt-4 border-t border-line pt-4">
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={handleLogout}
              iconLeft={<LogOut size={15} />}
            >
              退出登录
            </Button>
          </div>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </Container>
  )
}
