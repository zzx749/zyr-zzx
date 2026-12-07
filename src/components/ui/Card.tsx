import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
  padded?: boolean
}

export function Card({
  className,
  interactive = false,
  padded = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-line bg-white',
        padded && 'p-5 sm:p-6',
        interactive &&
          'transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card',
        className,
      )}
      {...props}
    />
  )
}
