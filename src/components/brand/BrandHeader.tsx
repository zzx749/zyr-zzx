import { useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Logo } from '@/components/ui/Logo'
import { useAppData } from '@/features/appData/AppDataContext'
import { cn } from '@/lib/cn'

const anchors = [
  { href: '#trust', label: '平台机制' },
  { href: '#how-it-works', label: '租赁流程' },
  { href: '#owner', label: '车主招募' },
  { href: '#faq', label: '常见问题' },
]

function workTarget(user: ReturnType<typeof useAppData>['currentUser']) {
  if (user?.roles.includes('ADMIN')) return '/admin'
  if (user?.roles.includes('OPERATOR')) return '/ops'
  return '/app'
}

export function BrandHeader() {
  const { currentUser } = useAppData()
  const [open, setOpen] = useState(false)
  const target = workTarget(currentUser)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-warm-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-white focus:px-4 focus:py-2 focus:text-sm"
      >
        跳到主要内容
      </a>
      <Container className="flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        <Logo to="/" />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="品牌导航">
          {anchors.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center rounded-lg px-3.5 py-2 text-sm font-medium text-ink-2 transition hover:bg-white hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {currentUser ? (
            <ButtonLink to={target} variant="ghost" size="sm">
              进入工作台
            </ButtonLink>
          ) : (
            <ButtonLink to="/login" variant="ghost" size="sm">
              登录
            </ButtonLink>
          )}
          <ButtonLink to="/bikes" size="sm" iconRight={<ArrowRight size={14} />}>
            浏览车源
          </ButtonLink>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ButtonLink to="/bikes" size="sm">
            浏览车源
          </ButtonLink>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex size-11 items-center justify-center rounded-lg text-ink-2 transition hover:bg-white hover:text-ink"
            aria-expanded={open}
            aria-controls="brand-mobile-nav"
            aria-label={open ? '关闭菜单' : '打开菜单'}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </Container>

      <div
        id="brand-mobile-nav"
        className={cn('border-t border-line bg-warm-50 lg:hidden', open ? 'block' : 'hidden')}
      >
        <Container className="flex flex-col gap-1 py-3">
          {anchors.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-3 text-sm font-medium text-ink-2 hover:bg-white hover:text-ink"
            >
              {item.label}
            </a>
          ))}
          <div className="mt-2 border-t border-line pt-3">
            {currentUser ? (
              <ButtonLink
                to={target}
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => setOpen(false)}
              >
                进入工作台
              </ButtonLink>
            ) : (
              <div className="flex gap-2">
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
