import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ChevronLeft, LogOut, Menu, X } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'
import { cn } from '@/lib/cn'

export interface PortalNavItem {
  to: string
  label: string
  icon: ReactNode
  end?: boolean
  permission?: string
  adminOnly?: boolean
}

export interface PortalLayoutProps {
  portal: 'owner' | 'ops' | 'admin'
  title: string
  subtitle: string
  nav: PortalNavItem[]
}

export function PortalLayout({ portal, title, subtitle, nav }: PortalLayoutProps) {
  const { currentUser, state, logout, hasPermission } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  if (!currentUser) return null

  const visibleNav = nav.filter((item) => {
    if (item.adminOnly && !currentUser.roles.includes('ADMIN')) return false
    if (item.permission && !hasPermission(item.permission) && !currentUser.roles.includes('ADMIN')) {
      return false
    }
    return true
  })

  const campus = state.campuses.find((item) => item.id === currentUser.campusId)
  const loginPath = portal === 'owner' ? '/login' : portal === 'ops' ? '/ops/login' : '/admin/login'

  const handleLogout = () => {
    logout()
    toast({ title: '已退出登录', tone: 'info' })
    navigate(loginPath, { replace: true })
  }

  return (
    <div className="min-h-dvh bg-warm-50">
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="[&_span]:text-ink">
              <Logo />
            </div>
            <span className="hidden h-5 w-px bg-line sm:block" />
            <span className="hidden text-xs font-medium text-ink-3 sm:block">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone="outline">
              {portal === 'admin' ? '全平台' : campus?.name ?? '未绑定校园'}
            </Badge>
            <Link
              to="/"
              className="hidden items-center gap-1 rounded-lg px-2.5 py-2 text-xs text-ink-3 hover:bg-warm-50 hover:text-ink sm:flex"
            >
              <ChevronLeft size={13} />
              用户端
            </Link>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                {currentUser.name.slice(0, 1)}
              </span>
              <span className="max-w-24 truncate text-xs font-medium text-ink">
                {currentUser.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full p-2 text-ink-3 hover:bg-warm-50 hover:text-ink"
                aria-label="退出登录"
              >
                <LogOut size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="rounded-lg p-2 text-ink-2 hover:bg-warm-50 lg:hidden"
              aria-label={open ? '关闭菜单' : '打开菜单'}
              aria-expanded={open}
            >
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        <div className={cn('border-t border-line bg-white lg:hidden', open ? 'block' : 'hidden')}>
          <div className="mx-auto max-w-[1440px] px-4 py-3">
            <div className="grid grid-cols-2 gap-1">
              {visibleNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium',
                      isActive ? 'bg-brand-50 text-brand-800' : 'text-ink-2 hover:bg-warm-50',
                    )
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-ink-2 hover:bg-warm-50"
            >
              <LogOut size={15} />
              退出登录
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24 rounded-2xl border border-line bg-white p-3">
            <div className="rounded-xl bg-warm-50 px-3 py-3">
              <p className="text-[11px] uppercase tracking-[0.16em] text-ink-3">
                {title}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">{subtitle}</p>
            </div>
            <nav className="mt-3 space-y-1" aria-label={title}>
              {visibleNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition',
                      isActive
                        ? 'bg-brand-50 font-medium text-brand-800'
                        : 'text-ink-2 hover:bg-warm-50 hover:text-ink',
                    )
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 border-t border-line pt-3">
              <Link
                to="/"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-ink-3 hover:bg-warm-50 hover:text-ink"
              >
                <ChevronLeft size={14} />
                返回用户端
              </Link>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
