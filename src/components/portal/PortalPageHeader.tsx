import type { ReactNode } from 'react'
import { usePageMeta } from '@/hooks/usePageMeta'

export function PortalPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  usePageMeta({
    title: `${title}｜绿行 GreenRide`,
    description: description ?? '绿行校园租赁平台管理工作台。',
  })
  const visibleEyebrow =
    eyebrow && !/^[\x20-\x7e]+$/.test(eyebrow.trim()) ? eyebrow : undefined

  return (
    <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {visibleEyebrow ? (
          <p className="text-sm font-medium text-brand-700">{visibleEyebrow}</p>
        ) : null}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string | number
  hint?: string
}) {
  return (
    <div className="rounded-card border border-line bg-white p-5">
      <p className="text-xs text-ink-3">{label}</p>
      <p className="num mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-3">{hint}</p> : null}
    </div>
  )
}
