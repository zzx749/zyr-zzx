import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { DateString } from '@/domain/types'
import { toDateString } from '@/domain/dates'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/Button'

export type CalendarDayState = 'AVAILABLE' | 'FULL' | 'UNAVAILABLE'

export interface CalendarRange {
  startDate?: DateString
  endDate?: DateString
}

export interface DateRangeCalendarProps {
  month: Date
  onMonthChange: (month: Date) => void
  range: CalendarRange
  onChange: (range: CalendarRange) => void
  getDayState: (date: DateString) => CalendarDayState
  isRangeSelectable?: (startDate: DateString, endDate: DateString) => boolean
  onRangeError?: (message: string) => void
  minDate?: DateString
  maxDate?: DateString
  className?: string
}

const weekdays = ['一', '二', '三', '四', '五', '六', '日']

export function DateRangeCalendar({
  month,
  onMonthChange,
  range,
  onChange,
  getDayState,
  isRangeSelectable,
  onRangeError,
  minDate,
  maxDate,
  className,
}: DateRangeCalendarProps) {
  const monthStart = startOfMonth(month)
  const monthEnd = endOfMonth(month)
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })

  const handleSelect = (date: DateString) => {
    const start = range.startDate
    const end = range.endDate

    if (!start || end) {
      onChange({ startDate: date })
      return
    }

    if (date <= start) {
      onChange({ startDate: date })
      return
    }

    if (isRangeSelectable && !isRangeSelectable(start, date)) {
      onRangeError?.('所选范围包含不可租或已约满日期，请重新选择。')
      return
    }

    onChange({ startDate: start, endDate: date })
  }

  return (
    <div className={cn('rounded-2xl border border-line bg-white p-4 sm:p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="size-9 px-0"
          onClick={() => onMonthChange(addMonths(month, -1))}
          aria-label="上个月"
        >
          <ChevronLeft size={18} />
        </Button>
        <p className="text-sm font-semibold text-ink">{format(month, 'yyyy年M月')}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="size-9 px-0"
          onClick={() => onMonthChange(addMonths(month, 1))}
          aria-label="下个月"
        >
          <ChevronRight size={18} />
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1">
        {weekdays.map((weekday) => (
          <div
            key={weekday}
            className="flex h-8 items-center justify-center text-[11px] font-medium text-ink-3"
          >
            {weekday}
          </div>
        ))}

        {days.map((date) => {
          const dateString = toDateString(date)
          const outside = !isSameMonth(date, month)
          const dayState = getDayState(dateString)
          const beforeMin = minDate ? dateString < minDate : false
          const afterMax = maxDate ? dateString > maxDate : false
          const disabled =
            outside ||
            dayState === 'UNAVAILABLE' ||
            dayState === 'FULL' ||
            beforeMin ||
            afterMax

          const isStart = range.startDate === dateString
          const isEnd = range.endDate === dateString
          const inRange =
            Boolean(range.startDate && range.endDate) &&
            dateString > (range.startDate ?? '') &&
            dateString < (range.endDate ?? '')

          return (
            <button
              key={dateString}
              type="button"
              disabled={disabled}
              onClick={() => handleSelect(dateString)}
              aria-pressed={isStart || isEnd}
              title={
                dayState === 'FULL'
                  ? '已约满'
                  : dayState === 'UNAVAILABLE'
                    ? '不可租'
                    : '可预约'
              }
              className={cn(
                'relative flex h-10 items-center justify-center rounded-lg text-sm transition',
                outside && 'opacity-0',
                !disabled && 'hover:bg-brand-50',
                disabled && 'cursor-not-allowed',
                dayState === 'FULL' && 'bg-warm-100 text-ink-3',
                dayState === 'UNAVAILABLE' && 'text-ink-3/40',
                inRange && 'bg-brand-50 text-brand-800',
                isStart && 'bg-brand-600 font-semibold text-white hover:bg-brand-700',
                isEnd &&
                  !isStart &&
                  'border border-brand-600 bg-white font-semibold text-brand-700 hover:bg-brand-50',
              )}
            >
              {format(parseISO(dateString), 'd')}
              {dayState === 'FULL' && !outside ? (
                <span className="absolute bottom-1 size-1 rounded-full bg-ink-3/40" />
              ) : null}
              {isEnd && !isStart ? (
                <span className="absolute -bottom-1 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-brand-600" />
              ) : null}
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-[11px] text-ink-2">
        <Legend className="bg-white ring-1 ring-line" label="可预约" />
        <Legend className="bg-warm-100" label="已约满" />
        <Legend className="bg-line/50" label="不可租" />
        <Legend className="bg-brand-50" label="选中范围" />
        <Legend className="bg-brand-600" label="开始日" />
        <Legend className="bg-white ring-1 ring-brand-600" label="还车日" />
      </div>
    </div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn('size-2.5 rounded-full', className)} />
      {label}
    </span>
  )
}
