import { describe, expect, it } from 'vitest'
import { createSeedState } from '@/data/seed'
import { getVehicleAvailability } from '@/domain/availability'
import { expirePendingPaymentOrders, expireRentalPaymentOrders } from '@/domain/orderExpiry'
import { getOrderPricing } from '@/domain/orderPricing'
import type { Order, PersistedStateV1 } from '@/domain/types'
import {
  acceptRentalRequest,
  approveExtension,
  cancelOrder,
  confirmReturnByStore,
  createRentalRequest,
  payOrder,
  rejectRentalRequest,
  requestEarlyReturn,
  requestExtension,
} from './orderService'

const NOW = new Date('2026-12-02T10:00:00.000Z')
const OWNER_ID = 'user-owner-2'
const TENANT_ID = 'user-demo'
const BIKE_ID = 'bike-v1'
const WINDOW = {
  startAt: '2026-12-20T10:00:00+08:00',
  endAt: '2026-12-20T12:00:00+08:00',
}
const SELECTED_PLAN = 'HOUR:120:2'

function makeState(): PersistedStateV1 {
  const state = createSeedState(NOW)
  return {
    ...state,
    bikes: state.bikes.map((bike) =>
      bike.id === BIKE_ID
        ? {
            ...bike,
            pricing: {
              ...bike.pricing,
              hourlyCents: 1000,
              halfDayCents: 10000,
            },
          }
        : bike,
    ),
  }
}

function createRequest(
  state: PersistedStateV1,
  overrides: Partial<Parameters<typeof createRentalRequest>[1]> = {},
  now: Date = NOW,
) {
  return createRentalRequest(
    state,
    {
      userId: TENANT_ID,
      bikeModelId: BIKE_ID,
      ...WINDOW,
      selectedPlanId: SELECTED_PLAN,
      insuranceSelected: false,
      renter: { name: '演示用户', phone: '13800138000' },
      ...overrides,
    },
    now,
  )
}

function acceptedOrder(now: Date = NOW) {
  const created = createRequest(makeState(), {}, now)
  const accepted = acceptRentalRequest(created.state, created.order.id, OWNER_ID, now)
  return { state: accepted.state, order: accepted.order }
}

function activeOrder(now: Date = NOW) {
  const accepted = acceptedOrder(now)
  const paid = payOrder(
    accepted.state,
    accepted.order.id,
    TENANT_ID,
    new Date(now.getTime() + 60_000),
  )
  return {
    state: {
      ...paid.state,
      orders: paid.state.orders.map((order) =>
        order.id === paid.order.id
          ? {
              ...order,
              status: 'IN_USE' as const,
              actualStartAt: order.startAt,
            }
          : order,
      ),
    } satisfies PersistedStateV1,
    order: {
      ...paid.order,
      status: 'IN_USE' as const,
      actualStartAt: paid.order.startAt,
    },
    extensionEndAt: '2026-12-20T15:00:00+08:00',
    extensionEndDate: '2026-12-20',
  }
}

function legacyOrder(overrides: Partial<Order> = {}): Order {
  const base = makeState().orders[0]
  return {
    ...base,
    id: 'legacy-test-order',
    bikeModelId: BIKE_ID,
    schemaVersion: 1,
    startAt: undefined,
    endAt: undefined,
    startDate: '2026-12-20',
    endDate: '2026-12-21',
    status: 'PENDING_CONFIRMATION',
    payment: {
      method: 'MOCK',
      status: 'PAID',
      amountPaidCents: 1000,
      refundedCents: 0,
    },
    ...overrides,
  }
}

describe('create rental request', () => {
  it('creates a pending-owner-acceptance order without a payment deadline', () => {
    const { state, order } = createRequest(makeState())

    expect(order.schemaVersion).toBe(2)
    expect(order.status).toBe('PENDING_OWNER_ACCEPTANCE')
    expect(order.startAt).toBe(WINDOW.startAt)
    expect(order.endAt).toBe(WINDOW.endAt)
    expect(order.acceptedAt).toBeUndefined()
    expect(order.paymentDeadline).toBeUndefined()
    expect(order.payment.status).toBe('UNPAID')
    expect(order.pricingSnapshot?.selectedPlanId).toBe(SELECTED_PLAN)
    expect(order.startDate).toBe('2026-12-20')
    expect(state.orders[0].id).toBe(order.id)
  })

  it('does not occupy the vehicle before owner acceptance', () => {
    const created = createRequest(makeState())
    const available = getVehicleAvailability({
      modelId: BIKE_ID,
      ...WINDOW,
      orders: created.state.orders,
      now: NOW,
    })
    expect(available.available).toBe(true)

    const second = createRequest(created.state)
    expect(second.order.id).not.toBe(created.order.id)
  })

  it('rejects invalid time windows and unknown plans', () => {
    const state = makeState()

    expect(() =>
      createRequest(state, {
        startAt: '2026-12-20T10:00:00+08:00',
        endAt: '2026-12-20T10:30:00+08:00',
      }),
    ).toThrow()
    expect(() =>
      createRequest(state, {
        startAt: '2026-12-20T10:15:00+08:00',
        endAt: '2026-12-20T12:00:00+08:00',
      }),
    ).toThrow()
    expect(() =>
      createRequest(state, { selectedPlanId: undefined }),
    ).toThrow('请先选择套餐方案')
    expect(() => createRequest(state, { selectedPlanId: 'UNKNOWN' })).toThrow(
      '所选套餐方案已失效',
    )
  })

  it('rejects a window occupied by an accepted order', () => {
    const accepted = acceptedOrder()
    expect(() =>
      createRequest(accepted.state),
    ).toThrow('已被其他有效订单占用')
  })

  it('blocks a legacy date-only conflict and an unresolved legacy order', () => {
    const state = makeState()

    const legacy = legacyOrder()
    expect(() =>
      createRequest({ ...state, orders: [legacy, ...state.orders] }),
    ).toThrow('已被其他有效订单占用')

    const unresolved = legacyOrder({
      id: 'unresolved-order',
      startDate: '',
      endDate: '',
    })
    expect(() =>
      createRequest({ ...state, orders: [unresolved, ...state.orders] }),
    ).toThrow('无法判断时间的历史订单')
  })
})

describe('owner accept request', () => {
  it('accepts only the real owner and writes deadline in one operation', () => {
    const created = createRequest(makeState())

    expect(() =>
      acceptRentalRequest(created.state, created.order.id, TENANT_ID, NOW),
    ).toThrow('只有该车辆的车主')

    const accepted = acceptRentalRequest(
      created.state,
      created.order.id,
      OWNER_ID,
      NOW,
    )
    expect(accepted.order.status).toBe('PENDING_PAYMENT')
    expect(accepted.order.acceptedAt).toBe(NOW.toISOString())
    expect(accepted.order.paymentDeadline).toBe(
      new Date(NOW.getTime() + 15 * 60_000).toISOString(),
    )
    expect(accepted.order.payment.status).toBe('UNPAID')
  })

  it('rejects duplicate acceptance and acceptance of processed orders', () => {
    const accepted = acceptedOrder()
    expect(() =>
      acceptRentalRequest(accepted.state, accepted.order.id, OWNER_ID, NOW),
    ).toThrow('已处理')

    const created = createRequest(makeState())
    const rejected = rejectRentalRequest(
      created.state,
      created.order.id,
      OWNER_ID,
      NOW,
    )
    expect(rejected.order.status).toBe('REJECTED')
    expect(() =>
      acceptRentalRequest(rejected.state, created.order.id, OWNER_ID, NOW),
    ).toThrow('已处理')
  })

  it('does not accept an order conflicting with another accepted order', () => {
    const first = createRequest(makeState())
    const second = createRequest(first.state)

    const acceptedFirst = acceptRentalRequest(
      second.state,
      first.order.id,
      OWNER_ID,
      NOW,
    )
    expect(() =>
      acceptRentalRequest(
        acceptedFirst.state,
        second.order.id,
        OWNER_ID,
        NOW,
      ),
    ).toThrow('已被其他有效订单占用')
  })

  it('allows one of several overlapping unaccepted requests to be accepted', () => {
    const first = createRequest(makeState())
    const second = createRequest(first.state)

    const accepted = acceptRentalRequest(
      second.state,
      second.order.id,
      OWNER_ID,
      NOW,
    )
    expect(accepted.order.id).toBe(second.order.id)
  })

  it('does not accept cancelled or payment-expired orders', () => {
    const created = createRequest(makeState())
    const cancelled = cancelOrder(
      created.state,
      created.order.id,
      TENANT_ID,
      '取消申请',
      NOW,
    )

    expect(() =>
      acceptRentalRequest(cancelled.state, created.order.id, OWNER_ID, NOW),
    ).toThrow('已处理')

    const manuallyExpired: PersistedStateV1 = {
      ...created.state,
      orders: created.state.orders.map((order) =>
        order.id === created.order.id
          ? { ...order, status: 'PAYMENT_EXPIRED' as const }
          : order,
      ),
    }
    expect(() =>
      acceptRentalRequest(manuallyExpired, created.order.id, OWNER_ID, NOW),
    ).toThrow('已处理')
  })
})

describe('owner reject request', () => {
  it('rejects only own pending request and releases the time range', () => {
    const created = createRequest(makeState())

    expect(() =>
      rejectRentalRequest(created.state, created.order.id, TENANT_ID, NOW),
    ).toThrow('只有该车辆的车主')

    const rejected = rejectRentalRequest(
      created.state,
      created.order.id,
      OWNER_ID,
      NOW,
    )
    expect(rejected.order.status).toBe('REJECTED')
    expect(rejected.order.rejectedAt).toBe(NOW.toISOString())
    expect(rejected.order.payment.status).toBe('UNPAID')
    expect(rejected.order.payment.amountPaidCents).toBe(0)
    expect(rejected.order.acceptedAt).toBeUndefined()

    const available = getVehicleAvailability({
      modelId: BIKE_ID,
      ...WINDOW,
      orders: rejected.state.orders,
      now: NOW,
    })
    expect(available.available).toBe(true)
  })

  it('cannot reject accepted orders or reject twice', () => {
    const accepted = acceptedOrder()
    expect(() =>
      rejectRentalRequest(accepted.state, accepted.order.id, OWNER_ID, NOW),
    ).toThrow('已处理')

    const created = createRequest(makeState())
    const rejected = rejectRentalRequest(
      created.state,
      created.order.id,
      OWNER_ID,
      NOW,
    )
    expect(() =>
      rejectRentalRequest(rejected.state, created.order.id, OWNER_ID, NOW),
    ).toThrow('已处理')
  })
})

describe('pay accepted order', () => {
  it('cannot pay before owner acceptance', () => {
    const created = createRequest(makeState())
    expect(() =>
      payOrder(created.state, created.order.id, TENANT_ID, NOW),
    ).toThrow('车主尚未接受')
  })

  it('cannot pay a rejected order', () => {
    const created = createRequest(makeState())
    const rejected = rejectRentalRequest(
      created.state,
      created.order.id,
      OWNER_ID,
      NOW,
    )
    expect(() =>
      payOrder(rejected.state, created.order.id, TENANT_ID, NOW),
    ).toThrow('车主已拒绝')
  })

  it('pays before the deadline, preserves the snapshot and prevents duplicate payment', () => {
    const accepted = acceptedOrder()
    const snapshotBefore = JSON.stringify(accepted.order.pricingSnapshot)
    const paid = payOrder(
      accepted.state,
      accepted.order.id,
      TENANT_ID,
      new Date(NOW.getTime() + 60_000),
    )

    expect(paid.order.status).toBe('AWAITING_PICKUP')
    expect(paid.order.payment.status).toBe('PAID')
    expect(paid.order.payment.amountPaidCents).toBe(
      getOrderPricing(paid.order).totalChargeCents,
    )
    expect(paid.order.depositStatus).toBe('PAID')
    expect(JSON.stringify(paid.order.pricingSnapshot)).toBe(snapshotBefore)

    expect(() =>
      payOrder(
        paid.state,
        paid.order.id,
        TENANT_ID,
        new Date(NOW.getTime() + 120_000),
      ),
    ).toThrow()
  })

  it('cannot pay at or after the deadline', () => {
    const accepted = acceptedOrder()
    const deadline = accepted.order.paymentDeadline!
    expect(() =>
      payOrder(accepted.state, accepted.order.id, TENANT_ID, new Date(deadline)),
    ).toThrow('支付已超时')
    expect(() =>
      payOrder(
        accepted.state,
        accepted.order.id,
        TENANT_ID,
        new Date(Date.parse(deadline) + 1),
      ),
    ).toThrow('支付已超时')
  })

  it('keeps the vehicle occupied after payment', () => {
    const accepted = acceptedOrder()
    const paid = payOrder(
      accepted.state,
      accepted.order.id,
      TENANT_ID,
      new Date(NOW.getTime() + 60_000),
    )
    const available = getVehicleAvailability({
      modelId: BIKE_ID,
      ...WINDOW,
      orders: paid.state.orders,
      now: NOW,
    })
    expect(available.available).toBe(false)
  })
})

describe('payment expiry', () => {
  it('does not expire unaccepted requests or orders before the deadline', () => {
    const created = createRequest(makeState())
    expect(
      expireRentalPaymentOrders(
        created.state,
        new Date(NOW.getTime() + 60 * 60_000),
      ).changed,
    ).toBe(false)

    const accepted = acceptedOrder()
    expect(
      expireRentalPaymentOrders(
        accepted.state,
        new Date(NOW.getTime() + 60_000),
      ).changed,
    ).toBe(false)
  })

  it('expires exactly at the payment deadline and releases the vehicle', () => {
    const accepted = acceptedOrder()
    const deadline = new Date(accepted.order.paymentDeadline!)
    const snapshotBefore = JSON.stringify(accepted.order.pricingSnapshot)
    const result = expireRentalPaymentOrders(accepted.state, deadline)

    expect(result.changed).toBe(true)
    expect(result.state.orders[0].status).toBe('PAYMENT_EXPIRED')
    expect(result.state.orders[0].payment.status).toBe('UNPAID')
    expect(result.state.orders[0].depositStatus).toBe('PENDING')
    expect(JSON.stringify(result.state.orders[0].pricingSnapshot)).toBe(
      snapshotBefore,
    )

    const available = getVehicleAvailability({
      modelId: BIKE_ID,
      ...WINDOW,
      orders: result.state.orders,
      now: deadline,
    })
    expect(available.available).toBe(true)

    const second = expireRentalPaymentOrders(result.state, deadline)
    expect(second.changed).toBe(false)
  })

  it('never expires an already paid order', () => {
    const accepted = acceptedOrder()
    const paid = payOrder(
      accepted.state,
      accepted.order.id,
      TENANT_ID,
      new Date(NOW.getTime() + 60_000),
    )
    const result = expireRentalPaymentOrders(
      paid.state,
      new Date(Date.parse(accepted.order.paymentDeadline!) + 1),
    )
    expect(result.changed).toBe(false)
    expect(result.state.orders[0].status).toBe('AWAITING_PICKUP')
  })

  it('does not touch legacy PENDING_CONFIRMATION orders', () => {
    const accepted = acceptedOrder()
    const stateWithLegacy: PersistedStateV1 = {
      ...accepted.state,
      orders: [...accepted.state.orders, legacyOrder()],
    }
    const result = expireRentalPaymentOrders(
      stateWithLegacy,
      new Date(NOW.getTime() + 24 * 60 * 60_000),
    )
    const legacy = result.state.orders.find(
      (order) => order.id === 'legacy-test-order',
    )
    expect(legacy?.status).toBe('PENDING_CONFIRMATION')
  })

  it('keeps the old expiry behavior through the combined entry point', () => {
    const base = makeState()
    const oldPending = legacyOrder({
      id: 'old-pending',
      status: 'PENDING_PAYMENT',
      payment: {
        method: 'MOCK',
        status: 'UNPAID',
        amountPaidCents: 0,
        refundedCents: 0,
      },
      expiresAt: new Date(NOW.getTime() - 60_000).toISOString(),
    })
    const result = expirePendingPaymentOrders(
      { ...base, orders: [oldPending] },
      NOW,
    )
    expect(result.state.orders[0].status).toBe('CANCELLED')
  })
})

describe('precise-time extension requests', () => {
  it('creates a pending extension without changing the original end or snapshot', () => {
    const active = activeOrder()
    const snapshotBefore = JSON.stringify(active.order.pricingSnapshot)
    const paymentBefore = JSON.stringify(active.order.payment)
    const endAtBefore = active.order.endAt
    const endDateBefore = active.order.endDate

    const result = requestExtension(
      active.state,
      active.order.id,
      TENANT_ID,
      active.extensionEndDate,
      NOW,
      active.extensionEndAt,
    )

    const updated = result.state.orders.find(
      (order) => order.id === active.order.id,
    )!
    expect(updated.status).toBe('IN_USE')
    expect(updated.endAt).toBe(endAtBefore)
    expect(updated.endDate).toBe(endDateBefore)
    expect(JSON.stringify(updated.pricingSnapshot)).toBe(snapshotBefore)
    expect(JSON.stringify(updated.payment)).toBe(paymentBefore)
    expect(updated.extensionRequests).toHaveLength(1)
    expect(updated.extensionRequests[0].status).toBe('PENDING')
    expect(updated.extensionRequests[0].oldEndAt).toBe(endAtBefore)
    expect(updated.extensionRequests[0].newEndAt).toBe(
      active.extensionEndAt,
    )
  })

  it('rejects invalid, non-aligned, too-short, past or non-owner requests', () => {
    const active = activeOrder()
    expect(() =>
      requestExtension(
        active.state,
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        '2026-12-20T12:00:00+08:00',
      ),
    ).toThrow('晚于原结束时间')
    expect(() =>
      requestExtension(
        active.state,
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        '2026-12-20T15:15:00+08:00',
      ),
    ).toThrow()
    expect(() =>
      requestExtension(
        active.state,
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        '2026-12-20T12:30:00+08:00',
      ),
    ).toThrow('至少为 60 分钟')
    expect(() =>
      requestExtension(
        active.state,
        active.order.id,
        OWNER_ID,
        active.extensionEndDate,
        NOW,
        active.extensionEndAt,
      ),
    ).toThrow()
  })

  it('rejects requests conflicting with an accepted other order', () => {
    const active = activeOrder()
    const other = createRequest(active.state, {
      startAt: '2026-12-20T13:00:00+08:00',
      endAt: '2026-12-20T14:00:00+08:00',
      selectedPlanId: 'HOUR:60:1',
    })
    const acceptedOther = acceptRentalRequest(
      other.state,
      other.order.id,
      OWNER_ID,
      NOW,
    )

    expect(() =>
      requestExtension(
        acceptedOther.state,
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        active.extensionEndAt,
      ),
    ).toThrow('续租新增时间段已被其他有效订单占用')
  })

  it('ignores unaccepted, cancelled and completed orders when checking extension', () => {
    const active = activeOrder()
    const unaccepted = createRequest(active.state, {
      startAt: '2026-12-20T13:00:00+08:00',
      endAt: '2026-12-20T14:00:00+08:00',
      selectedPlanId: 'HOUR:60:1',
    })
    expect(() =>
      requestExtension(
        unaccepted.state,
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        active.extensionEndAt,
      ),
    ).not.toThrow()

    const acceptedOther = acceptRentalRequest(
      unaccepted.state,
      unaccepted.order.id,
      OWNER_ID,
      NOW,
    )
    const cancelledOther = cancelOrder(
      acceptedOther.state,
      unaccepted.order.id,
      TENANT_ID,
      '取消冲突预约',
      NOW,
    )
    expect(() =>
      requestExtension(
        cancelledOther.state,
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        active.extensionEndAt,
      ),
    ).not.toThrow()
  })

  it('rejects legacy date-only and unresolved conflicts', () => {
    const active = activeOrder()
    const legacy = legacyOrder({
      id: 'legacy-extension-conflict',
      status: 'PENDING_CONFIRMATION',
      startDate: '2026-12-20',
      endDate: '2026-12-21',
    })
    expect(() =>
      requestExtension(
        { ...active.state, orders: [...active.state.orders, legacy] },
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        active.extensionEndAt,
      ),
    ).toThrow('续租新增时间段已被其他有效订单占用')

    const unresolved = legacyOrder({
      id: 'unresolved-extension',
      status: 'PENDING_CONFIRMATION',
      startDate: '',
      endDate: '',
    })
    expect(() =>
      requestExtension(
        { ...active.state, orders: [...active.state.orders, unresolved] },
        active.order.id,
        TENANT_ID,
        active.extensionEndDate,
        NOW,
        active.extensionEndAt,
      ),
    ).toThrow('无法判断时间的历史订单')
  })
})

describe('extension approval', () => {
  it('rechecks conflicts at approval and fails if a new conflict appeared', () => {
    const active = activeOrder()
    const requested = requestExtension(
      active.state,
      active.order.id,
      TENANT_ID,
      active.extensionEndDate,
      NOW,
      active.extensionEndAt,
    )
    const requestId = requested.request.id

    const other = createRequest(requested.state, {
      startAt: '2026-12-20T13:00:00+08:00',
      endAt: '2026-12-20T14:00:00+08:00',
      selectedPlanId: 'HOUR:60:1',
    })
    const acceptedOther = acceptRentalRequest(
      other.state,
      other.order.id,
      OWNER_ID,
      NOW,
    )

    expect(() =>
      approveExtension(
        acceptedOther.state,
        active.order.id,
        requestId,
        NOW,
        OWNER_ID,
      ),
    ).toThrow('续租新增时间段已被其他有效订单占用')

    const unchanged = acceptedOther.state.orders.find(
      (order) => order.id === active.order.id,
    )!
    expect(unchanged.endAt).toBe(active.order.endAt)
    expect(
      unchanged.extensionRequests.find((item) => item.id === requestId)?.status,
    ).toBe('PENDING')
  })

  it('approves without a new conflict and updates only endAt/endDate/payment', () => {
    const active = activeOrder()
    const requested = requestExtension(
      active.state,
      active.order.id,
      TENANT_ID,
      active.extensionEndDate,
      NOW,
      active.extensionEndAt,
    )
    const snapshotBefore = JSON.stringify(
      requested.order.pricingSnapshot,
    )
    const startAtBefore = requested.order.startAt
    const paymentBefore = requested.order.payment.amountPaidCents

    const approved = approveExtension(
      requested.state,
      active.order.id,
      requested.request.id,
      NOW,
      OWNER_ID,
    )

    expect(approved.order.endAt).toBe(active.extensionEndAt)
    expect(approved.order.endDate).toBe(active.extensionEndDate)
    expect(approved.order.startAt).toBe(startAtBefore)
    expect(JSON.stringify(approved.order.pricingSnapshot)).toBe(
      snapshotBefore,
    )
    expect(
      approved.order.extensionRequests[0].status,
    ).toBe('APPROVED')
    expect(approved.order.payment.amountPaidCents).toBeGreaterThanOrEqual(
      paymentBefore,
    )
  })

  it('rejects non-owner, wrong request, and repeated approval', () => {
    const active = activeOrder()
    const requested = requestExtension(
      active.state,
      active.order.id,
      TENANT_ID,
      active.extensionEndDate,
      NOW,
      active.extensionEndAt,
    )
    expect(() =>
      approveExtension(
        requested.state,
        active.order.id,
        requested.request.id,
        NOW,
        TENANT_ID,
      ),
    ).toThrow('只有该车辆的车主')

    expect(() =>
      approveExtension(
        requested.state,
        active.order.id,
        'missing-request',
        NOW,
        OWNER_ID,
      ),
    ).toThrow('不存在或已处理')

    const approved = approveExtension(
      requested.state,
      active.order.id,
      requested.request.id,
      NOW,
      OWNER_ID,
    )
    expect(() =>
      approveExtension(
        approved.state,
        active.order.id,
        requested.request.id,
        NOW,
        OWNER_ID,
      ),
    ).toThrow('不存在或已处理')
  })

  it('keeps legacy extension behavior on date fields', () => {
    const base = makeState()
    const oldOrder = legacyOrder({
      id: 'legacy-active',
      ownerId: OWNER_ID,
      status: 'IN_USE',
      startDate: '2026-12-20',
      endDate: '2026-12-21',
      startAt: undefined,
      endAt: undefined,
    })
    const stateWithOld = { ...base, orders: [oldOrder] }
    const requested = requestExtension(
      stateWithOld,
      oldOrder.id,
      TENANT_ID,
      '2026-12-22',
      NOW,
    )
    expect(requested.order.endDate).toBe('2026-12-21')
    expect(requested.order.quote).toEqual(oldOrder.quote)
    expect(requested.request.newEndAt).toBeUndefined()

    const approved = approveExtension(
      requested.state,
      oldOrder.id,
      requested.request.id,
      NOW,
      OWNER_ID,
    )
    expect(approved.order.endDate).toBe('2026-12-22')
    expect(approved.order.endAt).toBeUndefined()
    expect(approved.order.quote).toEqual(requested.request.newQuote)
  })
})

describe('return request and overtime settlement', () => {
  const lateReturnAt = new Date('2026-12-20T13:30:00+08:00')
  const confirmAt = new Date('2026-12-20T13:35:00+08:00')

  it('records actualEndAt on return request without changing pricing or payment', () => {
    const active = activeOrder()
    const snapshotBefore = JSON.stringify(active.order.pricingSnapshot)
    const paymentBefore = JSON.stringify(active.order.payment)

    const requested = requestEarlyReturn(
      active.state,
      active.order.id,
      TENANT_ID,
      ['data:image/png;base64,return'],
      '车辆已归还',
      lateReturnAt,
    )

    expect(requested.order.status).toBe('RETURN_REQUESTED')
    expect(requested.order.actualEndAt).toBe(lateReturnAt.toISOString())
    expect(requested.order.returnSettlement).toBeUndefined()
    expect(JSON.stringify(requested.order.pricingSnapshot)).toBe(
      snapshotBefore,
    )
    expect(JSON.stringify(requested.order.payment)).toBe(paymentBefore)
    expect(requested.order.endAt).toBe(active.order.endAt)
  })

  it('rejects non-tenant, non-IN_USE and duplicate return requests', () => {
    const active = activeOrder()
    expect(() =>
      requestEarlyReturn(
        active.state,
        active.order.id,
        OWNER_ID,
        [],
        undefined,
        lateReturnAt,
      ),
    ).toThrow()

    const awaitingPayment = acceptedOrder()
    expect(() =>
      requestEarlyReturn(
        awaitingPayment.state,
        awaitingPayment.order.id,
        TENANT_ID,
        [],
        undefined,
        lateReturnAt,
      ),
    ).toThrow('只有租赁中的订单')

    const requested = requestEarlyReturn(
      active.state,
      active.order.id,
      TENANT_ID,
      [],
      undefined,
      lateReturnAt,
    )
    expect(() =>
      requestEarlyReturn(
        requested.state,
        active.order.id,
        TENANT_ID,
        [],
        undefined,
        lateReturnAt,
      ),
    ).toThrow('只有租赁中的订单')
  })

  it('requires tenant return request and actualEndAt before owner confirmation', () => {
    const active = activeOrder()
    expect(() =>
      confirmReturnByStore(
        active.state,
        active.order.id,
        { actorId: OWNER_ID, commissionRate: 0.12 },
        confirmAt,
      ),
    ).toThrow('等待租客提交还车申请')

    const requested = requestEarlyReturn(
      active.state,
      active.order.id,
      TENANT_ID,
      [],
      undefined,
      lateReturnAt,
    )
    const withoutActual = {
      ...requested.state,
      orders: requested.state.orders.map((order) =>
        order.id === active.order.id
          ? { ...order, actualEndAt: undefined }
          : order,
      ),
    }
    expect(() =>
      confirmReturnByStore(
        withoutActual,
        active.order.id,
        { actorId: OWNER_ID, commissionRate: 0.12 },
        confirmAt,
      ),
    ).toThrow('实际归还时间')

    expect(() =>
      confirmReturnByStore(
        requested.state,
        active.order.id,
        { actorId: TENANT_ID, commissionRate: 0.12 },
        confirmAt,
      ),
    ).toThrow('只有该车辆的车主')
  })

  it('completes with an independent overtime settlement and no snapshot/payment change', () => {
    const active = activeOrder()
    const requested = requestEarlyReturn(
      active.state,
      active.order.id,
      TENANT_ID,
      ['data:image/png;base64,return'],
      '车辆已归还',
      lateReturnAt,
    )
    const snapshotBefore = JSON.stringify(requested.order.pricingSnapshot)
    const paymentBefore = JSON.stringify(requested.order.payment)

    const completed = confirmReturnByStore(
      requested.state,
      active.order.id,
      {
        actorId: OWNER_ID,
        photos: ['data:image/png;base64,owner-return'],
        note: '已核对车辆',
        commissionRate: 0.12,
      },
      confirmAt,
    )

    expect(completed.order.status).toBe('COMPLETED')
    expect(completed.order.actualEndAt).toBe(lateReturnAt.toISOString())
    expect(completed.order.payment.amountPaidCents).toBe(
      JSON.parse(paymentBefore).amountPaidCents,
    )
    expect(JSON.stringify(completed.order.pricingSnapshot)).toBe(
      snapshotBefore,
    )
    expect(completed.order.returnSettlement).toMatchObject({
      agreedEndAt: active.order.endAt,
      actualEndAt: lateReturnAt.toISOString(),
      graceMinutes: 30,
      overtimeMinutes: 90,
      billedOvertimeHours: 2,
      hourlyRateCents: 1000,
      overtimeFeeCents: 2000,
      status: 'CALCULATED',
    })

    const available = getVehicleAvailability({
      modelId: BIKE_ID,
      ...WINDOW,
      orders: completed.state.orders,
      now: confirmAt,
    })
    expect(available.available).toBe(true)

    expect(() =>
      confirmReturnByStore(
        completed.state,
        active.order.id,
        { actorId: OWNER_ID, commissionRate: 0.12 },
        confirmAt,
      ),
    ).toThrow()
  })

  it('marks overtime as negotiation-required when hourly price is missing', () => {
    const active = activeOrder()
    const stateWithoutHourly: PersistedStateV1 = {
      ...active.state,
      bikes: active.state.bikes.map((bike) =>
        bike.id === BIKE_ID
          ? {
              ...bike,
              pricing: { ...bike.pricing, hourlyCents: undefined },
            }
          : bike,
      ),
    }

    const requested = requestEarlyReturn(
      stateWithoutHourly,
      active.order.id,
      TENANT_ID,
      [],
      undefined,
      lateReturnAt,
    )
    const completed = confirmReturnByStore(
      requested.state,
      active.order.id,
      { actorId: OWNER_ID, commissionRate: 0.12 },
      confirmAt,
    )

    expect(completed.order.returnSettlement?.status).toBe(
      'NEGOTIATION_REQUIRED',
    )
    expect(completed.order.returnSettlement?.overtimeMinutes).toBe(90)
    expect(completed.order.returnSettlement?.billedOvertimeHours).toBe(2)
    expect(completed.order.returnSettlement?.overtimeFeeCents).toBeUndefined()
    expect(completed.order.returnSettlement?.hourlyRateCents).toBeUndefined()
  })

  it('uses the renewed endAt when calculating overtime', () => {
    const active = activeOrder()
    const extensionEndAt = '2026-12-20T15:00:00+08:00'
    const requestedExtension = requestExtension(
      active.state,
      active.order.id,
      TENANT_ID,
      '2026-12-20',
      NOW,
      extensionEndAt,
    )
    const approvedExtension = approveExtension(
      requestedExtension.state,
      active.order.id,
      requestedExtension.request.id,
      NOW,
      OWNER_ID,
    )

    const returnRequest = requestEarlyReturn(
      approvedExtension.state,
      active.order.id,
      TENANT_ID,
      [],
      undefined,
      new Date('2026-12-20T16:30:00+08:00'),
    )
    const completed = confirmReturnByStore(
      returnRequest.state,
      active.order.id,
      { actorId: OWNER_ID, commissionRate: 0.12 },
      new Date('2026-12-20T16:35:00+08:00'),
    )

    expect(completed.order.returnSettlement?.agreedEndAt).toBe(
      extensionEndAt,
    )
    expect(completed.order.returnSettlement?.overtimeMinutes).toBe(90)
    expect(completed.order.returnSettlement?.billedOvertimeHours).toBe(2)
    expect(completed.order.returnSettlement?.overtimeFeeCents).toBe(2000)
  })

  it('keeps legacy return completion free of new settlement fields', () => {
    const base = makeState()
    const oldOrder = legacyOrder({
      id: 'legacy-return',
      ownerId: OWNER_ID,
      status: 'IN_USE',
      startDate: '2026-12-20',
      endDate: '2026-12-21',
      startAt: undefined,
      endAt: undefined,
    })
    const stateWithOld = { ...base, orders: [oldOrder] }
    const requested = requestEarlyReturn(
      stateWithOld,
      oldOrder.id,
      TENANT_ID,
      [],
      undefined,
      NOW,
    )
    expect(requested.order.actualEndAt).toBeUndefined()

    const completed = confirmReturnByStore(
      requested.state,
      oldOrder.id,
      { actorId: OWNER_ID, commissionRate: 0.12 },
      NOW,
    )
    expect(completed.order.status).toBe('COMPLETED')
    expect(completed.order.actualEndAt).toBeUndefined()
    expect(completed.order.returnSettlement).toBeUndefined()
    expect(completed.order.quote).toEqual(oldOrder.quote)
  })
})
