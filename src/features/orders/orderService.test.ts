import { describe, expect, it } from 'vitest'
import { createSeedState, DEMO_USER_ID } from '@/data/seed'
import { addDaysToDateString, todayString } from '@/domain/dates'
import type { Order, PersistedStateV1 } from '@/domain/types'
import {
  confirmOrder,
  confirmReturnByStore,
  createOrder,
  payOrder,
  pickupOrder,
  requestEarlyReturn,
  submitOrderReview,
} from './orderService'

const OWNER_ID = 'user-owner-2'
const BIKE_ID = 'bike-v1'

function setup(): { state: PersistedStateV1; now: Date } {
  const now = new Date()
  return { state: createSeedState(now), now }
}

function createPaidOrder(now: Date): { state: PersistedStateV1; order: Order } {
  const state = createSeedState(now)
  const today = todayString(now)
  const created = createOrder(
    state,
    {
      userId: DEMO_USER_ID,
      bikeModelId: BIKE_ID,
      startDate: today,
      endDate: addDaysToDateString(today, 2),
      insuranceSelected: false,
      renter: { name: '演示用户', phone: '13800138000' },
    },
    now,
  )
  const paid = payOrder(created.state, created.order.id, DEMO_USER_ID, now)
  return { state: paid.state, order: paid.order }
}

describe('C2C order creation', () => {
  it('creates an order without any platform store', () => {
    const { state, now } = setup()
    const today = todayString(now)
    const result = createOrder(
      state,
      {
        userId: DEMO_USER_ID,
        bikeModelId: BIKE_ID,
        startDate: today,
        endDate: addDaysToDateString(today, 2),
        insuranceSelected: false,
        renter: { name: '演示用户', phone: '13800138000' },
      },
      now,
    )

    expect(result.order.pickupStoreId).toBeUndefined()
    expect(result.order.returnStoreId).toBeUndefined()
    expect(result.order.status).toBe('PENDING_PAYMENT')
    expect(result.order.ownerId).toBe(OWNER_ID)
  })

  it('rejects booking your own listing', () => {
    const { state, now } = setup()
    const today = todayString(now)
    expect(() =>
      createOrder(
        state,
        {
          userId: DEMO_USER_ID,
          bikeModelId: 'bike-c1',
          startDate: today,
          endDate: addDaysToDateString(today, 2),
          insuranceSelected: false,
          renter: { name: '演示用户', phone: '13800138000' },
        },
        now,
      ),
    ).toThrow('不能预约自己发布的车辆')
  })

  it('rejects a listing that is not published', () => {
    const { state, now } = setup()
    const today = todayString(now)
    expect(() =>
      createOrder(
        state,
        {
          userId: DEMO_USER_ID,
          bikeModelId: 'bike-pending-1',
          startDate: today,
          endDate: addDaysToDateString(today, 2),
          insuranceSelected: false,
          renter: { name: '演示用户', phone: '13800138000' },
        },
        now,
      ),
    ).toThrow('该车辆暂不可租')
  })
})

describe('C2C handover, commission and review', () => {
  it('records handover evidence and freezes commission on completion', () => {
    const { state, order } = createPaidOrder(new Date())
    const now = new Date()

    const confirmed = confirmOrder(state, order.id, now, OWNER_ID).state
    const pickedUp = pickupOrder(
      confirmed,
      order.id,
      { actorId: DEMO_USER_ID, photos: ['data:image/png;base64,pickup'] },
      now,
    )
    const requested = requestEarlyReturn(
      pickedUp.state,
      order.id,
      DEMO_USER_ID,
      ['data:image/png;base64,return'],
      '车辆状况良好',
      now,
    )
    const completed = confirmReturnByStore(
      requested.state,
      order.id,
      {
        actorId: OWNER_ID,
        photos: ['data:image/png;base64,owner-return'],
        commissionRate: 0.12,
      },
      now,
    )

    const completedOrder = completed.order
    expect(completedOrder.status).toBe('COMPLETED')
    expect(completedOrder.handover?.pickup?.photos).toHaveLength(1)
    expect(completedOrder.handover?.return?.photos).toHaveLength(1)
    expect(completedOrder.commissionCents).toBe(
      Math.round(completedOrder.quote.amountDueCents * 0.12),
    )
    expect(completedOrder.ownerReceivableCents).toBe(
      completedOrder.quote.amountDueCents - (completedOrder.commissionCents ?? 0),
    )
    expect(completedOrder.depositStatus).toBe('REFUNDED')
  })

  it('accepts one review per completed order', () => {
    const completedOrder: Order = {
      ...createPaidOrder(new Date()).order,
      status: 'COMPLETED',
      commissionCents: 100,
      ownerReceivableCents: 900,
    }
    const { state } = setup()
    const withOrder: PersistedStateV1 = {
      ...state,
      orders: [completedOrder, ...state.orders],
    }

    const reviewed = submitOrderReview(
      withOrder,
      completedOrder.id,
      DEMO_USER_ID,
      5,
      '交接顺利，车况很好。',
    )
    expect(reviewed.order.review?.rating).toBe(5)

    expect(() =>
      submitOrderReview(
        reviewed.state,
        completedOrder.id,
        DEMO_USER_ID,
        4,
        '重复评价',
      ),
    ).toThrow('该订单已经评价过了')
  })
})
