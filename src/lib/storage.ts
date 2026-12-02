import { createSeedState } from '@/data/seed'
import { expirePendingPaymentOrders } from '@/domain/orderExpiry'
import type { PersistedStateV1 } from '@/domain/types'

export const STORAGE_KEY = 'greenride.state.v2'

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function isPersistedState(value: unknown): value is PersistedStateV1 {
  if (!value || typeof value !== 'object') return false
  const state = value as Partial<PersistedStateV1>
  return (
    state.version === 1 &&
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

export function loadAppState(now: Date = new Date()): PersistedStateV1 {
  if (!hasStorage()) {
    return createSeedState(now)
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seeded = createSeedState(now)
      saveAppState(seeded)
      return seeded
    }

    const parsed: unknown = JSON.parse(raw)
    if (!isPersistedState(parsed)) {
      throw new Error('Invalid persisted state')
    }

    const { state, changed } = expirePendingPaymentOrders(parsed, now)
    if (changed) {
      saveAppState(state)
    }
    return state
  } catch {
    const seeded = createSeedState(now)
    saveAppState(seeded)
    return seeded
  }
}

export function saveAppState(state: PersistedStateV1, now: Date = new Date()): void {
  if (!hasStorage()) return

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: now.toISOString() }),
    )
  } catch {
    // 本地存储不可用时保持内存态，避免阻断演示。
  }
}

export function resetAppState(now: Date = new Date()): PersistedStateV1 {
  const seeded = createSeedState(now)
  saveAppState(seeded, now)
  return seeded
}

export function clearAppState(): void {
  if (!hasStorage()) return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
