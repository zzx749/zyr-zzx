import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Menu, UserRound, X } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'
import { cn } from '@/lib/cn'

const navItems = [
  { label: '首页', to: '/' },
  { label: '租车', to: '/bikes' },
  { label: '门店', to: '/stores' },
  { label: '优惠券', to: '/coupons' },
  { label: '帮助中心', to: '/support' },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { currentUser, logout } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setOpen(false)
    toast({ title: '已退出登录', tone: 'info' })
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-warm-50/95 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="主导航">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3.5 py-2 text-sm font-medium transition',
                  isActive
                    ? 'bg-white text-ink shadow-sm'
                    : 'text-ink-2 hover:bg-white/70 hover:text-ink',
                )
              }
              end={item.to === '/'}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {currentUser ? (
            <>
              <Link
                to="/account"
                className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink transition hover:border-brand-200"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                  {currentUser.name.slice(0, 1)}
                </span>
                <span className="max-w-24 truncate">{currentUser.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full p-2 text-ink-3 transition hover:bg-white hover:text-ink"
                aria-label="退出登录"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost" size="sm">
                登录
              </ButtonLink>
              <ButtonLink to="/register" size="sm">
                注册
              </ButtonLink>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-ink-2 transition hover:bg-white hover:text-ink lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? '关闭菜单' : '打开菜单'}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </Container>

      <div
        id="mobile-nav"
        className={cn(
          'border-t border-line bg-warm-50 lg:hidden',
          open ? 'block' : 'hidden',
        )}
      >
        <Container className="flex flex-col gap-1 py-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-white text-ink'
                    : 'text-ink-2 hover:bg-white hover:text-ink',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}

          <div className="mt-2 border-t border-line pt-3">
            {currentUser ? (
              <div className="space-y-1">
                <Link
                  to="/account"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-white"
                >
                  <UserRound size={16} />
                  个人中心
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink-2 hover:bg-white hover:text-ink"
                >
                  <LogOut size={16} />
                  退出登录
                </button>
              </div>
            ) : (
              <div className="flex gap-2 px-1">
                <ButtonLink
                  to="/login"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => setOpen(false)}
                >
                  登录
                </ButtonLink>
                <ButtonLink
                  to="/register"
                  size="sm"
                  fullWidth
                  onClick={() => setOpen(false)}
                >
                  注册
                </ButtonLink>
              </div>
            )}
          </div>
        </Container>
      </div>
    </header>
  )
}
