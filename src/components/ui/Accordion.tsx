import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface AccordionItem {
  id: string
  title: string
  content: string
  meta?: string
}

export interface AccordionProps {
  items: AccordionItem[]
  defaultOpenId?: string
  className?: string
}

export function Accordion({ items, defaultOpenId, className }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null)
  const baseId = useId()

  return (
    <div className={cn('divide-y divide-line rounded-2xl border border-line bg-white', className)}>
      {items.map((item) => {
        const open = openId === item.id
        const panelId = `${baseId}-panel-${item.id}`
        const buttonId = `${baseId}-button-${item.id}`

        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenId(open ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-warm-50/70"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  {item.meta ? (
                    <span className="text-xs font-medium text-brand-700">
                      {item.meta}
                    </span>
                  ) : null}
                  <span className="text-sm font-medium text-ink">{item.title}</span>
                </span>
                <ChevronDown
                  size={18}
                  className={cn(
                    'shrink-0 text-ink-3 transition-transform duration-200',
                    open && 'rotate-180',
                  )}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!open}
              className="px-5 pb-5 text-sm leading-7 text-ink-2"
            >
              {item.content}
            </div>
          </div>
        )
      })}
    </div>
  )
}
