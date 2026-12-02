import { cn } from '@/lib/cn'

export interface TabItem {
  value: string
  label: string
  count?: number
  disabled?: boolean
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange: (value: string) => void
  variant?: 'pill' | 'underline'
  className?: string
  ariaLabel?: string
}

export function Tabs({
  items,
  value,
  onChange,
  variant = 'pill',
  className,
  ariaLabel = '页面筛选',
}: TabsProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        variant === 'pill'
          ? 'inline-flex flex-wrap gap-1 rounded-xl bg-warm-100 p-1'
          : 'flex gap-6 overflow-x-auto border-b border-line',
        className,
      )}
    >
      {items.map((item) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={selected}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition',
              'disabled:cursor-not-allowed disabled:opacity-45',
              variant === 'pill'
                ? selected
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-ink-2 hover:text-ink'
                : selected
                  ? 'border-b-2 border-brand-600 pb-3 text-brand-700'
                  : 'border-b-2 border-transparent pb-3 text-ink-2 hover:text-ink',
            )}
          >
            {item.label}
            {typeof item.count === 'number' ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] leading-none',
                  selected
                    ? 'bg-brand-50 text-brand-700'
                    : 'bg-warm-100 text-ink-3',
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
