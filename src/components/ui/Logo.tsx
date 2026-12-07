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
      className={cn('inline-flex min-h-11 items-center gap-2.5 rounded-lg', className)}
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
      <span className="flex items-baseline gap-2 whitespace-nowrap">
        <span
          className={cn(
            'font-display text-[17px] font-semibold tracking-tight',
            light ? 'text-white' : 'text-ink',
          )}
        >
          绿行
        </span>
        <span
          className={cn(
            'text-xs font-medium uppercase tracking-[0.18em]',
            light ? 'text-white/60' : 'text-ink-3',
          )}
        >
          GreenRide
        </span>
      </span>
    </Link>
  )
}
