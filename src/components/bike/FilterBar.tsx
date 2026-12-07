import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface FilterOption {
  value: string
  label: string
}

export interface FilterBarProps {
  category: string
  categoryOptions: FilterOption[]
  query: string
  sort: string
  sortOptions: FilterOption[]
  hasDateFilter: boolean
  availableOnly: boolean
  onCategoryChange: (value: string) => void
  onQueryChange: (value: string) => void
  onSortChange: (value: string) => void
  onToggleAvailable: () => void
  onReset: () => void
  onOpenSheet: () => void
}

const selectClass =
  'h-11 rounded-control border border-line bg-white px-3 text-sm text-ink outline-none transition focus:border-brand-500'

export function FilterBar({
  category,
  categoryOptions,
  query,
  sort,
  sortOptions,
  hasDateFilter,
  availableOnly,
  onCategoryChange,
  onQueryChange,
  onSortChange,
  onToggleAvailable,
  onReset,
  onOpenSheet,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      <div className="min-w-0 flex-1">
        <label
          htmlFor="bike-filter-search"
          className="mb-1 block text-xs font-medium text-ink-3"
        >
          搜索车源
        </label>
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            id="bike-filter-search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="车型、品牌或特点"
            className="h-11 w-full rounded-control border border-line bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-brand-500"
          />
        </div>
      </div>

      <div className="hidden items-end gap-2 lg:flex">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-3">
          车型
          <select
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            className={selectClass}
          >
            {categoryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-3">
          排序
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
            className={selectClass}
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {hasDateFilter ? (
          <button
            type="button"
            onClick={onToggleAvailable}
            aria-pressed={availableOnly}
            className={cn(
              'inline-flex h-11 items-center gap-1.5 rounded-control border px-3 text-sm font-medium transition',
              availableOnly
                ? 'border-brand-600 bg-brand-50 text-brand-800'
                : 'border-line bg-white text-ink-2 hover:border-brand-200',
            )}
          >
            仅看可租
          </button>
        ) : null}
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-11 items-center gap-1.5 rounded-control px-3 text-sm text-ink-2 transition hover:bg-warm-100 hover:text-ink"
        >
          <RotateCcw size={14} />
          重置
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenSheet}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-line bg-white px-4 text-sm font-medium text-ink-2 lg:hidden"
      >
        <SlidersHorizontal size={15} />
        筛选
      </button>
    </div>
  )
}
