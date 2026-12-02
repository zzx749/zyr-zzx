import { Bike } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn('inline-flex items-center gap-2.5 rounded-lg', className)}
      aria-label="绿行 GreenRide 首页"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-brand-600 text-white">
        <Bike size={20} strokeWidth={1.9} />
      </span>
      <span className="leading-none">
        <span className="block text-base font-semibold tracking-tight text-ink">
          绿行
        </span>
        <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.22em] text-ink-3">
          GreenRide
        </span>
      </span>
    </Link>
  )
}
