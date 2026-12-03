import { Bike } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export function Logo({
  className,
  tone = 'dark',
  to = '/',
}: {
  className?: string
  tone?: 'dark' | 'light'
  to?: string
}) {
  const light = tone === 'light'

  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2.5 rounded-lg', className)}
      aria-label="绿行 GreenRide 首页"
    >
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-xl',
          light ? 'bg-white text-brand-700' : 'bg-brand-600 text-white',
        )}
      >
        <Bike size={20} strokeWidth={1.9} />
      </span>
      <span className="leading-none">
        <span
          className={cn(
            'block text-base font-semibold tracking-tight',
            light ? 'text-white' : 'text-ink',
          )}
        >
          绿行
        </span>
        <span
          className={cn(
            'mt-1 block text-[10px] font-medium uppercase tracking-[0.22em]',
            light ? 'text-white/60' : 'text-ink-3',
          )}
        >
          GreenRide
        </span>
      </span>
    </Link>
  )
}
