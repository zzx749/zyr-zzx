import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSeedState } from '@/data/seed'
import { getOrderPricing } from '@/domain/orderPricing'
import type {
  Order,
  OrderPricingSnapshot,
  PersistedState,
  PriceQuote,
} from '@/domain/types'
import {
  backupStateV1,
  migrateStateV1ToV2,
  STATE_BACKUP_KEY,
  type StorageLike,
} from './stateMigration'
import {
  clearAppState,
  getPersistenceMode,
  loadAppState,
  loadAppStateWithStatus,
  resetAppState,
  saveAppState,
  STORAGE_KEY,
} from './storage'

const now = new Date('2026-12-03T10:00:00.000Z')

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>()
  failOnSet = new Set<string>()

  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    if (this.failOnSet.has(key)) {
      throw new Error(`setItem failed: ${key}`)
    }
    this.map.set(key, value)
  }

  removeItem(key: string): void {
    this.map.delete(key)
  }
}

function installStorage(storage: MemoryStorage) {
  vi.stubGlobal('window', { localStorage: storage })
}

function createV1State(): PersistedState {
  const seed = createSeedState(now)
  const orders = seed.orders.map((order) => {
    const copy = { ...order }
    delete copy.schemaVersion
    delete copy.legacyStatus
    return copy
  })
  return { ...seed, version: 1, orders }
}

function protectedOrderData(order: Order) {
  return {
    id: order.id,
    status: order.status,
    startDate: order.startDate,
    endDate: order.endDate,
    rentalDays: order.rentalDays,
    quote: order.quote,
    payment: order.payment,
    depositStatus: order.depositStatus,
    commissionCents: order.commissionCents,
    ownerReceivableCents: order.ownerReceivableCents,
    settlementId: order.settlementId,
    cancellation: order.cancellation,
    returnInfo: order.returnInfo,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('v1 → v2 state migration', () => {
  it('uses fixed amount snapshots for legacy demo orders', () => {
    const state = createSeedState(now)
    const completed = state.orders.find((order) => order.id === 'seed-order-2')
    const paidWaiting = state.orders.find((order) => order.id === 'seed-order-5')

    expect(state.version).toBe(2)
    expect(completed?.quote.amountDueCents).toBe(31500)
    expect(completed?.commissionCents).toBe(3780)
    expect(completed?.ownerReceivableCents).toBe(27720)
    expect(paidWaiting?.quote.amountDueCents).toBe(13500)
    expect(paidWaiting?.payment.amountPaidCents).toBe(68500)
  })

  it('migrates v1 to v2 and backs up the original raw state', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    const raw = JSON.stringify(v1)
    storage.setItem(STORAGE_KEY, raw)
    installStorage(storage)

    const migrated = loadAppState(now)

    expect(migrated.version).toBe(2)
    expect(storage.getItem(STATE_BACKUP_KEY)).toBe(raw)
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}').version).toBe(2)
    for (const order of migrated.orders) {
      expect(order.schemaVersion).toBe(1)
      expect(order.legacyStatus).toBe(order.status)
    }
  })

  it('does not change historical amounts, payments, commission or settlements', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    storage.setItem(STORAGE_KEY, JSON.stringify(v1))
    installStorage(storage)

    const migrated = loadAppState(now)

    for (const before of v1.orders) {
      const after = migrated.orders.find((order) => order.id === before.id)
      expect(after).toBeTruthy()
      expect(protectedOrderData(after!)).toEqual(protectedOrderData(before))
    }
    expect(migrated.settlements).toEqual(v1.settlements)
    expect(migrated.withdrawals).toEqual(v1.withdrawals)
    expect(migrated.refunds).toEqual(v1.refunds)
  })

  it('preserves legacy PENDING_PAYMENT and PENDING_CONFIRMATION semantics', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    storage.setItem(STORAGE_KEY, JSON.stringify(v1))
    installStorage(storage)

    const migrated = loadAppState(now)
    const pendingPayment = migrated.orders.find(
      (order) => order.id === 'seed-order-6',
    )
    const pendingConfirmation = migrated.orders.find(
      (order) => order.id === 'seed-order-5',
    )

    expect(pendingPayment?.status).toBe('PENDING_PAYMENT')
    expect(pendingPayment?.legacyStatus).toBe('PENDING_PAYMENT')
    expect(pendingPayment?.acceptedAt).toBeUndefined()
    expect(pendingConfirmation?.status).toBe('PENDING_CONFIRMATION')
    expect(pendingConfirmation?.legacyStatus).toBe('PENDING_CONFIRMATION')
    expect(pendingConfirmation?.acceptedAt).toBeUndefined()
  })

  it('is idempotent and does not overwrite an existing backup', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    const raw = JSON.stringify(v1)
    storage.setItem(STORAGE_KEY, raw)
    storage.setItem(STATE_BACKUP_KEY, 'existing-backup')
    installStorage(storage)

    const first = loadAppState(now)
    const second = loadAppState(now)

    expect(second.orders).toEqual(first.orders)
    expect(second.settlements).toEqual(first.settlements)
    expect(second.withdrawals).toEqual(first.withdrawals)
    expect(second.version).toBe(2)
    expect(storage.getItem(STATE_BACKUP_KEY)).toBe('existing-backup')

    const migratedTwice = migrateStateV1ToV2(first)
    expect(migratedTwice).toEqual(first)
  })

  it('keeps the original data when migration fails', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    v1.orders = [null as unknown as Order]
    const raw = JSON.stringify(v1)
    storage.setItem(STORAGE_KEY, raw)
    installStorage(storage)

    const fallback = loadAppState(now)

    expect(fallback.version).toBe(2)
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
    expect(storage.getItem(STATE_BACKUP_KEY)).toBe(raw)
  })

  it('keeps the original data when backup cannot be written', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    const raw = JSON.stringify(v1)
    storage.setItem(STORAGE_KEY, raw)
    storage.failOnSet.add(STATE_BACKUP_KEY)
    installStorage(storage)

    loadAppState(now)

    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
  })

  it('keeps a single original backup across repeated migrations', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    const raw = JSON.stringify(v1)
    storage.setItem(STORAGE_KEY, raw)
    installStorage(storage)

    expect(backupStateV1(storage, 'new-raw')).toBe('created')
    expect(backupStateV1(storage, 'another-raw')).toBe('exists')
    expect(storage.getItem(STATE_BACKUP_KEY)).toBe('new-raw')
  })
})

describe('read-only persistence guard', () => {
  it('blocks every persistence entry point after migration failure', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    v1.orders = [null as unknown as Order]
    const raw = JSON.stringify(v1)
    storage.setItem(STORAGE_KEY, raw)
    installStorage(storage)

    const result = loadAppStateWithStatus(now)
    expect(result.persistenceMode).toBe('read-only')
    expect(result.error).toBeTruthy()
    expect(getPersistenceMode()).toBe('read-only')

    const before = storage.getItem(STORAGE_KEY)
    expect(saveAppState(createSeedState(now), now)).toBe(false)
    resetAppState(now)
    expect(clearAppState()).toBe(false)

    expect(storage.getItem(STORAGE_KEY)).toBe(before)
    expect(getPersistenceMode()).toBe('read-only')
  })

  it('blocks persistence when backup fails', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    const raw = JSON.stringify(v1)
    storage.setItem(STORAGE_KEY, raw)
    storage.failOnSet.add(STATE_BACKUP_KEY)
    installStorage(storage)

    const result = loadAppStateWithStatus(now)

    expect(result.persistenceMode).toBe('read-only')
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
    expect(saveAppState(createSeedState(now), now)).toBe(false)
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
  })

  it('allows persistence after a successful load and migration', () => {
    const storage = new MemoryStorage()
    const v1 = createV1State()
    storage.setItem(STORAGE_KEY, JSON.stringify(v1))
    installStorage(storage)

    const result = loadAppStateWithStatus(now)

    expect(result.persistenceMode).toBe('normal')
    expect(getPersistenceMode()).toBe('normal')
    expect(saveAppState(createSeedState(now), now)).toBe(true)
  })

  it('re-evaluates read-only mode after refresh', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEY, '{broken-json')
    installStorage(storage)

    expect(loadAppStateWithStatus(now).persistenceMode).toBe('read-only')
    expect(loadAppStateWithStatus(now).persistenceMode).toBe('read-only')
    expect(saveAppState(createSeedState(now), now)).toBe(false)

    storage.setItem(STORAGE_KEY, JSON.stringify(createSeedState(now)))
    const recovered = loadAppStateWithStatus(now)

    expect(recovered.persistenceMode).toBe('normal')
    expect(saveAppState(createSeedState(now), now)).toBe(true)
  })

  it('allows first-run seed persistence when no data exists', () => {
    const storage = new MemoryStorage()
    installStorage(storage)

    const result = loadAppStateWithStatus(now)

    expect(result.persistenceMode).toBe('normal')
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
  })
})

describe('getOrderPricing', () => {
  it('reads the historical quote when no new snapshot exists', () => {
    const order = createSeedState(now).orders[0]
    expect(getOrderPricing(order)).toBe(order.quote)
  })

  it('prefers the new pricing snapshot for new orders', () => {
    const order = createSeedState(now).orders[0]
    const quote: PriceQuote = order.quote
    const snapshot: OrderPricingSnapshot = {
      ...quote,
      version: 2,
      startAt: '2026-12-03T10:00:00.000Z',
      endAt: '2026-12-04T10:00:00.000Z',
      durationMinutes: 1440,
      rentalPlan: 'DAY',
      primaryPlan: 'DAY',
      isMixedPlan: false,
      selectedPlanId: 'DAY:1',
      recommendedPlanId: 'DAY:1',
      insuranceDays: 1,
      discountCents: 0,
      netRentCents: quote.rentSubtotalCents,
      commissionBaseCents: quote.rentSubtotalCents,
      commissionBaseAfterCouponCents: quote.rentSubtotalCents,
      overtimeFeeCents: 0,
    }
    const modernOrder: Order = { ...order, pricingSnapshot: snapshot }

    expect(getOrderPricing(modernOrder)).toBe(snapshot)
  })
})
