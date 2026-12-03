import { describe, expect, it } from 'vitest'
import { createSeedState, DEMO_USER_ID } from '@/data/seed'
import { expirePendingPaymentOrders } from './orderExpiry'
import type { Order, UserCoupon } from './types'

const now = new Date(2026, 11, 2, 10, 0, 0)

function createPendingOrder(
  expiresAt: string,
  overrides: Partial<Order> = {},
): Order {
  return {
    id: 'order-expiring',
    orderNo: 'R202612020001',
    userId: DEMO_USER_ID,
    ownerId: DEMO_USER_ID,
    campusId: 'campus-main',
    bikeModelId: 'bike-c1',
    unitId: 'unit-c1-jingan-1',
    startDate: '2026-12-05',
    endDate: '2026-12-08',
    rentalDays: 3,
    pickupStoreId: 'store-jingan',
    returnStoreId: 'store-jingan',
    status: 'PENDING_PAYMENT',
    renter: { name: '演示用户', phone: '13800138000' },
    quote: {
      rentalDays: 3,
      planLines: [],
      baseRentCents: 17700,
      rentSubtotalCents: 17700,
      packageDiscountCents: 0,
      insuranceSelected: false,
      insuranceCents: 0,
      oneWayFeeCents: 0,
      couponDiscountCents: 0,
      depositCents: 80000,
      amountDueCents: 17700,
      totalChargeCents: 97700,
    },
    couponId: 'coupon-new-30',
    payment: {
      method: 'MOCK',
      status: 'UNPAID',
      amountPaidCents: 0,
      refundedCents: 0,
    },
    depositStatus: 'PENDING',
    expiresAt,
    extensionRequests: [],
    events: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    ...overrides,
  }
}

describe('order expiry', () => {
  it('cancels unpaid orders after 15 minutes and restores the coupon', () => {
    const state = createSeedState(now)
    const lockedCoupon: UserCoupon = {
      id: 'uc-locked',
      userId: DEMO_USER_ID,
      couponId: 'coupon-new-30',
      status: 'LOCKED',
      claimedAt: now.toISOString(),
      orderId: 'order-expiring',
    }

    const result = expirePendingPaymentOrders(
      {
        ...state,
        orders: [createPendingOrder(new Date(now.getTime() - 60_000).toISOString())],
        userCoupons: [...state.userCoupons, lockedCoupon],
      },
      now,
    )

    expect(result.changed).toBe(true)
    expect(result.expiredOrderIds).toEqual(['order-expiring'])
    expect(result.state.orders[0].status).toBe('CANCELLED')
    expect(result.state.orders[0].cancellation?.reason).toContain('支付超时')
    expect(
      result.state.userCoupons.find((item) => item.id === 'uc-locked')?.status,
    ).toBe('AVAILABLE')
  })

  it('leaves orders before the deadline unchanged', () => {
    const state = createSeedState(now)
    const result = expirePendingPaymentOrders(
      {
        ...state,
        orders: [createPendingOrder(new Date(now.getTime() + 60_000).toISOString())],
      },
      now,
    )

    expect(result.changed).toBe(false)
    expect(result.state.orders[0].status).toBe('PENDING_PAYMENT')
  })

  it('does not apply new payment-deadline expiry to legacy PENDING_PAYMENT', () => {
    const state = createSeedState(now)
    const legacyOrder = createPendingOrder(
      new Date(now.getTime() - 60_000).toISOString(),
      { schemaVersion: 1, legacyStatus: 'PENDING_PAYMENT' },
    )
    const result = expirePendingPaymentOrders(
      { ...state, orders: [legacyOrder] },
      now,
    )

    expect(result.changed).toBe(true)
    expect(result.state.orders[0].status).toBe('CANCELLED')
    expect(result.state.orders[0].cancellation?.reason).toBe(
      '支付超时，系统自动取消',
    )
  })

  it('does not treat legacy PENDING_CONFIRMATION as a new pending-payment order', () => {
    const state = createSeedState(now)
    const legacyPaid = createPendingOrder(
      new Date(now.getTime() - 60_000).toISOString(),
      { status: 'PENDING_CONFIRMATION', schemaVersion: 1 },
    )
    const result = expirePendingPaymentOrders(
      { ...state, orders: [legacyPaid] },
      now,
    )

    expect(result.changed).toBe(false)
    expect(result.state.orders[0].status).toBe('PENDING_CONFIRMATION')
  })

  it('does not expire a new order before paymentDeadline exists', () => {
    const state = createSeedState(now)
    const newOrder = createPendingOrder(
      new Date(now.getTime() - 60_000).toISOString(),
      { schemaVersion: 2, acceptedAt: undefined, paymentDeadline: undefined },
    )
    const result = expirePendingPaymentOrders(
      { ...state, orders: [newOrder] },
      now,
    )

    expect(result.changed).toBe(false)
    expect(result.state.orders[0].status).toBe('PENDING_PAYMENT')
  })

  it('does not expire a new accepted order before its deadline', () => {
    const state = createSeedState(now)
    const newOrder = createPendingOrder(
      new Date(now.getTime() - 60_000).toISOString(),
      {
        schemaVersion: 2,
        acceptedAt: new Date(now.getTime() - 5 * 60_000).toISOString(),
        paymentDeadline: new Date(now.getTime() + 10 * 60_000).toISOString(),
      },
    )
    const result = expirePendingPaymentOrders(
      { ...state, orders: [newOrder] },
      now,
    )

    expect(result.changed).toBe(false)
  })

  it('expires only new accepted orders whose payment deadline has passed', () => {
    const state = createSeedState(now)
    const newOrder = createPendingOrder(
      new Date(now.getTime() + 60_000).toISOString(),
      {
        schemaVersion: 2,
        acceptedAt: new Date(now.getTime() - 20 * 60_000).toISOString(),
        paymentDeadline: new Date(now.getTime() - 60_000).toISOString(),
      },
    )
    const result = expirePendingPaymentOrders(
      { ...state, orders: [newOrder] },
      now,
    )

    expect(result.changed).toBe(true)
    expect(result.state.orders[0].status).toBe('PAYMENT_EXPIRED')
    expect(result.state.orders[0].paymentDeadline).toBeDefined()
    expect(
      result.state.orders[0].events.some(
        (event) => event.type === 'PAYMENT_EXPIRED',
      ),
    ).toBe(true)
    expect(result.state.orders[0].payment.status).toBe('UNPAID')
  })

  it('does not expire an already paid order', () => {
    const state = createSeedState(now)
    const paid = createPendingOrder(
      new Date(now.getTime() - 60_000).toISOString(),
      {
        schemaVersion: 2,
        acceptedAt: new Date(now.getTime() - 20 * 60_000).toISOString(),
        paymentDeadline: new Date(now.getTime() - 60_000).toISOString(),
        payment: {
          method: 'MOCK',
          status: 'PAID',
          amountPaidCents: 97700,
          refundedCents: 0,
        },
      },
    )
    const result = expirePendingPaymentOrders(
      { ...state, orders: [paid] },
      now,
    )

    expect(result.changed).toBe(false)
  })
})
