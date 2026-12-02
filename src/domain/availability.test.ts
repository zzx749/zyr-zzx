import { describe, expect, it } from 'vitest'
import { createSeedState } from '@/data/seed'
import {
  addDaysToDateString,
  todayString,
} from './dates'
import {
  checkAvailability,
  isBlockingOrder,
  rangesOverlap,
} from './availability'
import type { Order } from './types'

const now = new Date(2026, 11, 2, 10, 0, 0)
const state = createSeedState(now)
const today = todayString(now)

describe('availability', () => {
  it('detects overlapping ranges and allows adjacent ranges', () => {
    expect(rangesOverlap('2026-12-02', '2026-12-05', '2026-12-04', '2026-12-06')).toBe(true)
    expect(rangesOverlap('2026-12-02', '2026-12-05', '2026-12-05', '2026-12-06')).toBe(false)
  })

  it('reports a seeded fully booked range', () => {
    const result = checkAvailability({
      modelId: 'bike-c1',
      storeId: 'store-jingan',
      startDate: addDaysToDateString(today, 20),
      endDate: addDaysToDateString(today, 25),
      units: state.units,
      stores: state.stores,
      orders: [],
      seedReservations: state.seedReservations,
      now,
    })

    expect(result.available).toBe(false)
    expect(result.reason).toBe('ALL_BOOKED')
  })

  it('reports availability after the seeded reservation ends', () => {
    const result = checkAvailability({
      modelId: 'bike-c1',
      storeId: 'store-jingan',
      startDate: addDaysToDateString(today, 5),
      endDate: addDaysToDateString(today, 8),
      units: state.units,
      stores: state.stores,
      orders: [],
      seedReservations: state.seedReservations,
      now,
    })

    expect(result.available).toBe(true)
    expect(result.freeUnitCount).toBeGreaterThan(0)
  })

  it('does not block inventory for expired pending-payment orders', () => {
    const expiredOrder = {
      status: 'PENDING_PAYMENT',
      expiresAt: new Date(now.getTime() - 60_000).toISOString(),
    } as Order
    const activeOrder = {
      status: 'PENDING_PAYMENT',
      expiresAt: new Date(now.getTime() + 60_000).toISOString(),
    } as Order

    expect(isBlockingOrder(expiredOrder, now)).toBe(false)
    expect(isBlockingOrder(activeOrder, now)).toBe(true)
  })
})
