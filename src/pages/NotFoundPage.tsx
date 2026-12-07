import { ArrowLeft, Compass } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { usePageMeta } from '@/hooks/usePageMeta'

export function NotFoundPage() {
  usePageMeta({"title":"页面不存在｜绿行 GreenRide","description":"你访问的页面不存在。"})
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Compass size={26} />
      </span>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-brand-700">
        404
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
        这条路线还没开通
      </h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-ink-2">
        你访问的页面不存在。先回到首页，或者去看看可租车型。
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <ButtonLink
          to="/"
          variant="primary"
          iconLeft={<ArrowLeft size={16} />}
        >
          返回首页
        </ButtonLink>
        <ButtonLink to="/bikes" variant="secondary">
          浏览车型
        </ButtonLink>
      </div>
    </Container>
  )
}
