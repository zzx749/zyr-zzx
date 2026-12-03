import { createSeedState } from '@/data/seed'
import { expirePendingPaymentOrders } from '@/domain/orderExpiry'
import type { PersistedState } from '@/domain/types'
import {
  backupStateV1,
  migrateStateV1ToV2,
  STATE_BACKUP_KEY,
} from './stateMigration'

export const STORAGE_KEY = 'greenride.state.v2'
export { STATE_BACKUP_KEY }

export type PersistenceMode = 'normal' | 'read-only'

export interface AppStateLoadResult {
  state: PersistedState
  persistenceMode: PersistenceMode
  error?: string
}

let persistenceMode: PersistenceMode = 'normal'
let lastLoadError: string | undefined

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export function getPersistenceMode(): PersistenceMode {
  return persistenceMode
}

export function getPersistenceError(): string | undefined {
  return lastLoadError
}

function isPersistedState(value: unknown): value is PersistedState {
  if (!value || typeof value !== 'object') return false
  const state = value as Partial<PersistedState>
  return (
    (state.version === 1 || state.version === 2) &&
    Array.isArray(state.users) &&
    Array.isArray(state.bikes) &&
    Array.isArray(state.stores) &&
    Array.isArray(state.units) &&
    Array.isArray(state.orders) &&
    Array.isArray(state.seedReservations) &&
    Array.isArray(state.coupons) &&
    Array.isArray(state.userCoupons) &&
    Array.isArray(state.favorites) &&
    Array.isArray(state.campuses) &&
    Array.isArray(state.complaints) &&
    Array.isArray(state.refunds) &&
    Array.isArray(state.withdrawals) &&
    Array.isArray(state.settlements) &&
    Array.isArray(state.announcements) &&
    Array.isArray(state.auditLogs) &&
    Array.isArray(state.messages) &&
    Boolean(state.platformRules)
  )
}

/**
 * 读取并迁移状态。
 * 任何解析、校验、备份或迁移失败都会进入只读模式；
 * 只读模式下 saveAppState / resetAppState 都不会写入 localStorage。
 */
export function loadAppStateWithStatus(
  now: Date = new Date(),
): AppStateLoadResult {
  // 每次加载都重新判定，允许修复数据后恢复正常持久化。
  persistenceMode = 'normal'
  lastLoadError = undefined

  if (!hasStorage()) {
    return {
      state: createSeedState(now),
      persistenceMode,
    }
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seeded = createSeedState(now)
      saveAppState(seeded)
      return { state: seeded, persistenceMode }
    }

    const parsed: unknown = JSON.parse(raw)
    if (!isPersistedState(parsed)) {
      throw new Error('Invalid persisted state')
    }

    let state: PersistedState = parsed
    if (state.version === 1) {
      // 先保存原始备份；备份失败会抛错并进入只读模式，绝不继续迁移。
      backupStateV1(window.localStorage, raw)
      state = migrateStateV1ToV2(state)
      saveAppState(state)
    }

    const { state: refreshed, changed } = expirePendingPaymentOrders(state, now)
    if (changed) {
      saveAppState(refreshed)
    }
    return { state: refreshed, persistenceMode }
  } catch (error) {
    // 迁移/解析失败时绝不 seed 覆盖用户数据，只返回内存种子供页面运行。
    persistenceMode = 'read-only'
    lastLoadError =
      error instanceof Error ? error.message : '本地数据加载失败'
    console.error('[GreenRide] 无法加载或迁移本地数据，原始数据已保留。', error)
    return {
      state: createSeedState(now),
      persistenceMode,
      error: lastLoadError,
    }
  }
}

export function loadAppState(now: Date = new Date()): PersistedState {
  return loadAppStateWithStatus(now).state
}

/** 统一持久化入口；只读模式返回 false，绝不写入 localStorage。 */
export function saveAppState(
  state: PersistedState,
  now: Date = new Date(),
): boolean {
  if (persistenceMode === 'read-only') return false
  if (!hasStorage()) return false

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: now.toISOString() }),
    )
    return true
  } catch {
    // 本地存储不可用时保持内存态，避免阻断演示。
    return false
  }
}

export function resetAppState(now: Date = new Date()): PersistedState {
  const seeded = createSeedState(now)
  if (persistenceMode !== 'read-only') {
    saveAppState(seeded, now)
  }
  return seeded
}

export function clearAppState(): boolean {
  if (persistenceMode === 'read-only') return false
  if (!hasStorage()) return false
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    return true
  } catch {
    // ignore
  }
  return false
}
