import { AlertTriangle } from 'lucide-react'
import { useAppData } from '@/features/appData/AppDataContext'

/**
 * 全局只读提示。迁移/校验失败时显示，普通模式不渲染。
 */
export function PersistenceNotice() {
  const { persistenceMode, persistenceError } = useAppData()
  if (persistenceMode !== 'read-only') return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-[100] mx-auto max-w-2xl rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 shadow-float sm:px-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">本地数据迁移失败，当前为只读演示模式</p>
          <p className="mt-1 text-xs leading-5 text-amber-900/80">
            原始数据与迁移备份已保留，当前所有操作只影响本次页面会话，不会写入
            localStorage。修复本地数据后刷新页面可重新判定。
          </p>
          {persistenceError ? (
            <p
              className="mt-1 truncate text-[11px] text-amber-800/60"
              title={persistenceError}
            >
              错误信息：{persistenceError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
