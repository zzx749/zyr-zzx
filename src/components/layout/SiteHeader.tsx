import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Menu, Repeat, UserRound, X } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'
import { cn } from '@/lib/cn'

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { state, currentUser, logout, switchIdentity } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()

  const homeHref = currentUser ? '/app' : '/'
  const navItems = [
    { label: currentUser ? '工作台' : '首页', to: homeHref, end: true },
    { label: '找车租车', to: '/bikes', end: false },
    { label: '我要出租', to: '/owner', end: false },
    { label: '我的订单', to: '/account/orders', end: false },
    { label: '消息', to: '/messages', end: false },
    { label: '帮助中心', to: '/support', end: false },
  ]

  const campus = state.campuses.find((item) => item.id === currentUser?.campusId)

  const handleIdentity = () => {
    if (!currentUser) return
    if (!currentUser.roles.includes('OWNER')) {
      navigate('/verification')
      return
    }
    if (currentUser.ownerVerification.status !== 'APPROVED') {
      navigate('/verification')
      return
    }
    const next = currentUser.activeIdentity === 'OWNER' ? 'TENANT' : 'OWNER'
    const result = switchIdentity(next)
    if (!result.ok) {
      toast({ title: result.message ?? '切换失败', tone: 'error' })
      return
    }
    setOpen(false)
    navigate(next === 'OWNER' ? '/owner' : '/app')
  }

  const handleLogout = () => {
    setOpen(false)
    logout()
    toast({ title: '已退出登录', tone: 'info' })
    window.location.replace('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-warm-50">
      <Container className="flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        <Logo to={homeHref} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="主导航">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center rounded-lg px-3.5 py-2 text-sm font-medium transition',
                  isActive
                    ? 'bg-white text-ink shadow-sm'
                    : 'text-ink-2 hover:bg-white/70 hover:text-ink',
                )
              }
              end={item.end}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {currentUser ? (
            <>
              <span className="hidden rounded-full bg-white px-2.5 py-1 text-xs text-ink-3 xl:inline">
                {campus?.name ?? '未绑定校园'}
              </span>
              <button
                type="button"
                onClick={handleIdentity}
                className="inline-flex min-h-11 items-center gap-1 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-100"
              >
                <Repeat size={12} />
                {currentUser.activeIdentity === 'OWNER' ? '切换租客' : '切换车主'}
              </button>
              <Link
                to="/account"
                className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink transition hover:border-brand-200"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                  {currentUser.name.slice(0, 1)}
                </span>
                <span className="max-w-24 truncate">{currentUser.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex size-11 items-center justify-center rounded-full text-ink-3 transition hover:bg-white hover:text-ink"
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
          className="flex size-11 items-center justify-center rounded-lg text-ink-2 transition hover:bg-white hover:text-ink lg:hidden"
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
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center rounded-lg px-3 py-3 text-sm font-medium transition',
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
                  onClick={handleIdentity}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-brand-700 hover:bg-white"
                >
                  <Repeat size={16} />
                  {currentUser.activeIdentity === 'OWNER' ? '切换为租客' : '切换为车主'}
                </button>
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
