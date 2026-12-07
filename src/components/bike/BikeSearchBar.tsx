import type { FormEvent } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'

export interface BikeSearchBarProps {
  campusId: string
  campusOptions: { value: string; label: string }[]
  startDate: string
  endDate: string
  minDate: string
  onCampusChange: (value: string) => void
  onStartChange: (value: string) => void
  onEndChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  error?: string
  hint?: string
}

/**
 * Extracted from the unused HomePage search form so the marketplace and any
 * future entry point share one date/campus search behaviour.
 */
export function BikeSearchBar({
  campusId,
  campusOptions,
  startDate,
  endDate,
  minDate,
  onCampusChange,
  onStartChange,
  onEndChange,
  onSubmit,
  error,
  hint,
}: BikeSearchBarProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <Select
          label="校园"
          value={campusId}
          onChange={(event) => onCampusChange(event.target.value)}
          options={campusOptions}
        />
        <Input
          label="开始日期"
          type="date"
          min={minDate}
          value={startDate}
          onChange={(event) => onStartChange(event.target.value)}
        />
        <Input
          label="结束日期"
          type="date"
          min={startDate || minDate}
          value={endDate}
          onChange={(event) => onEndChange(event.target.value)}
        />
        <Button type="submit" size="lg" iconRight={<Search size={16} />}>
          应用日期
        </Button>
      </div>
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-3">{hint}</p>
      ) : null}
    </form>
  )
}
