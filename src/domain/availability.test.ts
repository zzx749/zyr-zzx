import { describe, expect, it } from 'vitest'
import { createSeedState } from '@/data/seed'
import {
  addDaysToDateString,
  todayString,
} from './dates'
import {
  checkAvailability,
  doesLegacyDateRangeOverlap,
  findConflictingOrders,
  getVehicleAvailability,
  hasTimeOverlap,
  isBlockingOrder,
  isOrderBlockingAvailability,
  isValidRentalWindow,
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

/* -------------------------------------------------------------------------- */
/* 精确时间可用性                                                              */
/* -------------------------------------------------------------------------- */

const baseOrder = state.orders[0]
const dayWindow = {
  startAt: '2026-12-05T10:00:00+08:00',
  endAt: '2026-12-05T12:00:00+08:00',
}

function payment(
  status: Order['payment']['status'] = 'PAID',
): Order['payment'] {
  return {
    method: 'MOCK',
    status,
    amountPaidCents: status === 'UNPAID' ? 0 : 1000,
    refundedCents: status === 'REFUNDED' ? 1000 : 0,
  }
}

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    ...baseOrder,
    id: 'test-order',
    bikeModelId: 'bike-v1',
    schemaVersion: 1,
    startAt: undefined,
    endAt: undefined,
    acceptedAt: undefined,
    paymentDeadline: undefined,
    expiresAt: undefined,
    startDate: '2026-12-05',
    endDate: '2026-12-08',
    status: 'PENDING_CONFIRMATION',
    payment: payment('PAID'),
    ...overrides,
  }
}

function acceptedNewOrder(overrides: Partial<Order> = {}): Order {
  return makeOrder({
    schemaVersion: 2,
    status: 'PENDING_PAYMENT',
    startAt: dayWindow.startAt,
    endAt: dayWindow.endAt,
    acceptedAt: new Date(now.getTime() - 60_000).toISOString(),
    paymentDeadline: new Date(now.getTime() + 30 * 60_000).toISOString(),
    payment: payment('UNPAID'),
    ...overrides,
  })
}

function availability(orders: Order[], excludeOrderId?: string) {
  return getVehicleAvailability({
    modelId: 'bike-v1',
    ...dayWindow,
    orders,
    excludeOrderId,
    now,
  })
}

describe('precise time window validation', () => {
  it('accepts 30-minute aligned windows of at least 60 minutes', () => {
    expect(
      isValidRentalWindow('2026-12-05T10:00:00+08:00', '2026-12-05T11:00:00+08:00'),
    ).toBe(true)
    expect(
      isValidRentalWindow('2026-12-05T10:00:00+08:00', '2026-12-05T11:30:00+08:00'),
    ).toBe(true)
    expect(
      isValidRentalWindow('2026-12-05T10:00:00+08:00', '2026-12-05T10:30:00+08:00'),
    ).toBe(false)
    expect(
      isValidRentalWindow('2026-12-05T10:00:00+08:00', '2026-12-05T10:45:00+08:00'),
    ).toBe(false)
    expect(
      isValidRentalWindow('2026-12-05T12:00:00+08:00', '2026-12-05T10:00:00+08:00'),
    ).toBe(false)
    expect(isValidRentalWindow('bad', '2026-12-05T11:00:00+08:00')).toBe(false)
  })
})

describe('half-open time overlap', () => {
  it('detects overlap and allows adjacent intervals', () => {
    const start = '2026-12-05T10:00:00+08:00'
    const end = '2026-12-05T12:00:00+08:00'

    expect(
      hasTimeOverlap(start, end, '2026-12-05T11:00:00+08:00', '2026-12-05T13:00:00+08:00'),
    ).toBe(true)
    expect(
      hasTimeOverlap(start, end, '2026-12-05T12:00:00+08:00', '2026-12-05T14:00:00+08:00'),
    ).toBe(false)
    expect(
      hasTimeOverlap(start, end, '2026-12-05T08:00:00+08:00', '2026-12-05T10:00:00+08:00'),
    ).toBe(false)
    expect(hasTimeOverlap(start, end, start, end)).toBe(true)
    expect(
      hasTimeOverlap(
        '2026-12-05T11:00:00+08:00',
        '2026-12-05T12:00:00+08:00',
        start,
        end,
      ),
    ).toBe(true)
    expect(
      hasTimeOverlap(
        '2026-12-05T10:00:00+08:00',
        '2026-12-05T12:00:00+08:00',
        '2026-12-06T10:00:00+08:00',
        '2026-12-06T12:00:00+08:00',
      ),
    ).toBe(false)
  })

  it('handles containment, crossing midnight, month/year boundaries and timezone offsets', () => {
    expect(
      hasTimeOverlap(
        '2026-12-05T10:00:00+08:00',
        '2026-12-05T14:00:00+08:00',
        '2026-12-05T11:00:00+08:00',
        '2026-12-05T12:00:00+08:00',
      ),
    ).toBe(true)
    expect(
      hasTimeOverlap(
        '2026-12-05T23:30:00+08:00',
        '2026-12-06T01:30:00+08:00',
        '2026-12-06T00:30:00+08:00',
        '2026-12-06T02:00:00+08:00',
      ),
    ).toBe(true)
    expect(
      hasTimeOverlap(
        '2026-11-30T23:00:00+08:00',
        '2026-12-01T02:00:00+08:00',
        '2026-12-01T01:00:00+08:00',
        '2026-12-01T03:00:00+08:00',
      ),
    ).toBe(true)
    expect(
      hasTimeOverlap(
        '2026-12-31T23:00:00+08:00',
        '2027-01-01T02:00:00+08:00',
        '2027-01-01T01:00:00+08:00',
        '2027-01-01T03:00:00+08:00',
      ),
    ).toBe(true)
    expect(
      hasTimeOverlap(
        '2026-12-05T19:00:00+08:00',
        '2026-12-05T20:00:00+08:00',
        '2026-12-05T10:30:00Z',
        '2026-12-05T11:30:00Z',
      ),
    ).toBe(true)
    expect(
      hasTimeOverlap(
        'invalid',
        '2026-12-05T12:00:00+08:00',
        '2026-12-05T10:00:00+08:00',
        '2026-12-05T11:00:00+08:00',
      ),
    ).toBe(false)
  })
})

describe('vehicle occupancy by order status', () => {
  it('does not block for a new application before owner acceptance', () => {
    const order = acceptedNewOrder({ acceptedAt: undefined, paymentDeadline: undefined })
    expect(isOrderBlockingAvailability(order, now)).toBe(false)
  })

  it('blocks accepted new orders awaiting payment, paid orders and active rentals', () => {
    expect(isOrderBlockingAvailability(acceptedNewOrder(), now)).toBe(true)
    expect(
      isOrderBlockingAvailability(
        acceptedNewOrder({ payment: payment('PAID') }),
        now,
      ),
    ).toBe(true)
    expect(
      isOrderBlockingAvailability(
        acceptedNewOrder({ status: 'AWAITING_PICKUP', payment: payment('PAID') }),
        now,
      ),
    ).toBe(true)
    expect(
      isOrderBlockingAvailability(
        acceptedNewOrder({ status: 'IN_USE', payment: payment('PAID') }),
        now,
      ),
    ).toBe(true)
    expect(
      isOrderBlockingAvailability(
        acceptedNewOrder({ status: 'RETURN_REQUESTED', payment: payment('PAID') }),
        now,
      ),
    ).toBe(true)
  })

  it('releases expired, completed, cancelled and refunded new orders', () => {
    expect(
      isOrderBlockingAvailability(
        acceptedNewOrder({
          paymentDeadline: new Date(now.getTime() - 10 * 60_000).toISOString(),
        }),
        now,
      ),
    ).toBe(false)
    expect(
      isOrderBlockingAvailability(acceptedNewOrder({ status: 'COMPLETED' }), now),
    ).toBe(false)
    expect(
      isOrderBlockingAvailability(acceptedNewOrder({ status: 'CANCELLED' }), now),
    ).toBe(false)
    expect(
      isOrderBlockingAvailability(
        acceptedNewOrder({ payment: payment('REFUNDED') }),
        now,
      ),
    ).toBe(false)
  })

  it('keeps legacy PENDING_PAYMENT and PENDING_CONFIRMATION semantics', () => {
    expect(
      isOrderBlockingAvailability(
        makeOrder({
          status: 'PENDING_PAYMENT',
          payment: payment('UNPAID'),
          expiresAt: new Date(now.getTime() + 60_000).toISOString(),
        }),
        now,
      ),
    ).toBe(true)
    expect(
      isOrderBlockingAvailability(
        makeOrder({
          status: 'PENDING_PAYMENT',
          payment: payment('UNPAID'),
          expiresAt: new Date(now.getTime() - 60_000).toISOString(),
        }),
        now,
      ),
    ).toBe(false)
    expect(
      isOrderBlockingAvailability(
        makeOrder({ status: 'PENDING_CONFIRMATION', payment: payment('PAID') }),
        now,
      ),
    ).toBe(true)
  })
})

describe('vehicle availability results', () => {
  it('allows a free window and reports duration', () => {
    const result = availability([])
    expect(result.available).toBe(true)
    expect(result.durationMinutes).toBe(120)
    expect(result.conflicts).toEqual([])
  })

  it('blocks an accepted new order with precise overlap', () => {
    const order = acceptedNewOrder()
    const result = availability([order])

    expect(result.available).toBe(false)
    expect(result.reason).toBe('TIME_CONFLICT')
    expect(result.conflicts).toHaveLength(1)
    expect(result.conflicts[0].order.id).toBe(order.id)
    expect(result.conflicts[0].reason).toBe('PRECISE_TIME_OVERLAP')
  })

  it('ignores an unaccepted new application even when its window overlaps', () => {
    const order = acceptedNewOrder({
      acceptedAt: undefined,
      paymentDeadline: undefined,
    })
    expect(availability([order]).available).toBe(true)
  })

  it('blocks legacy date-only orders without fabricating precise times', () => {
    const order = makeOrder({
      id: 'legacy-order',
      status: 'PENDING_CONFIRMATION',
      startAt: undefined,
      endAt: undefined,
    })
    const result = availability([order])

    expect(result.available).toBe(false)
    expect(result.conflicts[0].reason).toBe('LEGACY_DATE_OVERLAP')
    expect(result.conflicts[0].order.id).toBe('legacy-order')
    expect(order.startAt).toBeUndefined()
    expect(order.endAt).toBeUndefined()
  })

  it('keeps legacy PENDING_PAYMENT blocking while its old expiry is valid', () => {
    const order = makeOrder({
      id: 'legacy-pending',
      status: 'PENDING_PAYMENT',
      payment: payment('UNPAID'),
      expiresAt: new Date(now.getTime() + 60_000).toISOString(),
    })
    const result = availability([order])

    expect(result.available).toBe(false)
    expect(result.conflicts[0].reason).toBe('LEGACY_DATE_OVERLAP')
  })

  it('allows adjacent precise and date-only intervals at boundaries', () => {
    const precise = acceptedNewOrder({
      id: 'adjacent-precise',
      startAt: '2026-12-05T08:00:00+08:00',
      endAt: '2026-12-05T10:00:00+08:00',
    })
    expect(availability([precise]).available).toBe(true)

    const legacy = makeOrder({
      id: 'adjacent-legacy',
      status: 'PENDING_CONFIRMATION',
      startDate: '2026-12-05',
      endDate: '2026-12-06',
    })
    const afterLegacy = getVehicleAvailability({
      modelId: 'bike-v1',
      startAt: '2026-12-06T00:00:00+08:00',
      endAt: '2026-12-06T02:00:00+08:00',
      orders: [legacy],
      now,
    })
    expect(afterLegacy.available).toBe(true)
  })

  it('returns all conflicts in a mixed old/new order set', () => {
    const newOrder = acceptedNewOrder({ id: 'new-conflict' })
    const legacyOrder = makeOrder({
      id: 'legacy-conflict',
      status: 'PENDING_CONFIRMATION',
    })
    const result = availability([newOrder, legacyOrder])

    expect(result.available).toBe(false)
    expect(result.conflicts.map((item) => item.reason)).toEqual([
      'LEGACY_DATE_OVERLAP',
      'PRECISE_TIME_OVERLAP',
    ])
  })

  it('ignores orders for another vehicle model', () => {
    const otherOrder = acceptedNewOrder({
      id: 'other-model',
      bikeModelId: 'bike-c1',
    })
    expect(availability([otherOrder]).available).toBe(true)
  })

  it('can exclude the current order during re-quote or extension checks', () => {
    const current = acceptedNewOrder({ id: 'current-order' })
    expect(availability([current], 'current-order').available).toBe(true)
  })

  it('rejects invalid requested windows with a clear reason', () => {
    const result = getVehicleAvailability({
      modelId: 'bike-v1',
      startAt: '2026-12-05T10:00:00+08:00',
      endAt: '2026-12-05T10:30:00+08:00',
      orders: [],
      now,
    })

    expect(result.available).toBe(false)
    expect(result.reason).toBe('INVALID_WINDOW')
    expect(result.durationMinutes).toBe(30)
  })

  it('blocks unresolved blocking orders that have neither time format', () => {
    const order = makeOrder({
      id: 'unresolved-order',
      status: 'PENDING_CONFIRMATION',
      startDate: '',
      endDate: '',
    })
    const result = availability([order])

    expect(result.available).toBe(false)
    expect(result.reason).toBe('UNRESOLVED_ORDER_TIME')
    expect(result.unresolvedOrderIds).toEqual(['unresolved-order'])
  })

  it('returns conflict orders through findConflictingOrders', () => {
    const order = acceptedNewOrder({ id: 'conflict-order' })
    const conflicts = findConflictingOrders({
      modelId: 'bike-v1',
      ...dayWindow,
      orders: [order],
      now,
    })

    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].order.id).toBe('conflict-order')
  })
})

describe('legacy date range compatibility', () => {
  it('uses old date ranges conservatively without writing precise times', () => {
    const order = makeOrder({
      startDate: '2026-12-05',
      endDate: '2026-12-08',
    })

    expect(doesLegacyDateRangeOverlap(order, dayWindow.startAt, dayWindow.endAt)).toBe(true)
    expect(
      doesLegacyDateRangeOverlap(
        order,
        '2026-12-08T00:00:00+08:00',
        '2026-12-08T02:00:00+08:00',
      ),
    ).toBe(false)
    expect(order.startAt).toBeUndefined()
  })
})
