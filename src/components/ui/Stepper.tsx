import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface StepItem {
  label: string
  description?: string
}

export interface StepperProps {
  steps: StepItem[]
  current: number
  onStepClick?: (index: number) => void
  className?: string
}

export function Stepper({ steps, current, onStepClick, className }: StepperProps) {
  return (
    <ol
      className={cn('grid gap-2', className)}
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((step, index) => {
        const completed = index < current
        const active = index === current
        const clickable = Boolean(onStepClick && index <= current)

        return (
          <li key={step.label} className="min-w-0">
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onStepClick?.(index)}
              className={cn(
                'flex h-full w-full flex-col items-start gap-2 rounded-xl p-2 text-left transition',
                clickable && 'hover:bg-warm-100',
                !clickable && 'cursor-default',
              )}
              aria-current={active ? 'step' : undefined}
            >
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition',
                  active && 'border-brand-600 bg-brand-600 text-white',
                  completed && 'border-brand-200 bg-brand-50 text-brand-700',
                  !active && !completed && 'border-line bg-white text-ink-3',
                )}
              >
                {completed ? <Check size={15} /> : index + 1}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    'block truncate text-xs font-medium sm:text-sm',
                    active || completed ? 'text-ink' : 'text-ink-3',
                  )}
                >
                  {step.label}
                </span>
                {step.description ? (
                  <span className="mt-0.5 block text-[11px] leading-4 text-ink-3">
                    {step.description}
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
