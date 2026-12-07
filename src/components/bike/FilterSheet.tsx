import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

export interface FilterSheetProps {
  open: boolean
  onClose: () => void
  onApply: () => void
  onReset: () => void
  children: ReactNode
}

export function FilterSheet({
  open,
  onClose,
  onApply,
  onReset,
  children,
}: FilterSheetProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="筛选车源"
      description="选择校园、车型、排序与可租状态。"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onReset}>
            重置
          </Button>
          <Button onClick={onApply}>应用筛选</Button>
        </>
      }
    >
      <div className="space-y-4">{children}</div>
    </Modal>
  )
}
