import { isExpired } from './dates'
import { isPaymentDeadlineReached } from './rentalTime'
import type { Order, PersistedState, UserCoupon } from './types'

export interface ExpiryResult {
  state: PersistedState
  changed: boolean
  expiredOrderIds: string[]
}

type ExpiryScope = 'legacy' | 'new' | 'all'

function shouldExpire(
  order: Order,
  now: Date,
  scope: ExpiryScope,
): 'legacy' | 'new' | null {
  if (order.status !== 'PENDING_PAYMENT') return null
  if (order.payment.status !== 'UNPAID') return null

  const isLegacy = order.schemaVersion !== 2
  if (scope === 'legacy' && !isLegacy) return null
  if (scope === 'new' && isLegacy) return null

  if (isLegacy) {
    // 历史订单继续使用旧的 expiresAt 语义。
    return isExpired(order.expiresAt, now) ? 'legacy' : null
  }

  // 新订单必须已经在车主接受后生成 paymentDeadline。
  if (!order.acceptedAt || !order.paymentDeadline) return null
  return isPaymentDeadlineReached(order.paymentDeadline, now) ? 'new' : null
}

function expireScope(
  state: PersistedState,
  now: Date,
  scope: ExpiryScope,
): ExpiryResult {
  const expiredOrderIds: string[] = []
  const expiredOrderIdSet = new Set<string>()

  const orders = state.orders.map((order) => {
    const kind = shouldExpire(order, now, scope)
    if (!kind) return order

    expiredOrderIds.push(order.id)
    expiredOrderIdSet.add(order.id)
    const expiredAt = now.toISOString()

    if (kind === 'new') {
      return {
        ...order,
        status: 'PAYMENT_EXPIRED',
        expiresAt: undefined,
        // 保留 acceptedAt / paymentDeadline 作为历史记录。
        events: [
          ...order.events,
          {
            id: `event-payment-expired-${order.id}`,
            type: 'PAYMENT_EXPIRED',
            actor: 'SYSTEM',
            at: expiredAt,
            note: '车主接受后未在 15 分钟内完成支付，预约时间段已释放。',
          },
        ],
        updatedAt: expiredAt,
      } satisfies Order
    }

    return {
      ...order,
      status: 'CANCELLED',
      expiresAt: undefined,
      cancellation: {
        reason: '支付超时，系统自动取消',
        cancelledAt: expiredAt,
        refundedCents: 0,
      },
      events: [
        ...order.events,
        {
          id: `event-expired-${order.id}`,
          type: 'EXPIRED',
          actor: 'SYSTEM',
          at: expiredAt,
          note: '订单创建后 15 分钟内未支付，库存与优惠券已释放。',
        },
      ],
      updatedAt: expiredAt,
    } satisfies Order
  })

  if (expiredOrderIds.length === 0) {
    return { state, changed: false, expiredOrderIds }
  }

  const userCoupons = state.userCoupons.map((userCoupon) => {
    if (
      userCoupon.status !== 'LOCKED' ||
      !userCoupon.orderId ||
      !expiredOrderIdSet.has(userCoupon.orderId)
    ) {
      return userCoupon
    }
    return restoreLockedCoupon(userCoupon, state, now)
  })

  return {
    state: {
      ...state,
      orders,
      userCoupons,
      updatedAt: now.toISOString(),
    },
    changed: true,
    expiredOrderIds,
  }
}

/** 只处理旧订单的 expiresAt 超时。 */
export function expireLegacyPendingPaymentOrders(
  state: PersistedState,
  now: Date = new Date(),
): ExpiryResult {
  return expireScope(state, now, 'legacy')
}

/** 只处理新流程中车主已接受、等待支付且已到截止时间的订单。 */
export function expireRentalPaymentOrders(
  state: PersistedState,
  now: Date = new Date(),
): ExpiryResult {
  return expireScope(state, now, 'new')
}

/** 现有统一入口：同时兼容旧过期与新支付超时。 */
export function expirePendingPaymentOrders(
  state: PersistedState,
  now: Date = new Date(),
): ExpiryResult {
  return expireScope(state, now, 'all')
}

function restoreLockedCoupon(
  userCoupon: UserCoupon,
  state: PersistedState,
  now: Date,
): UserCoupon {
  const coupon = state.coupons.find((item) => item.id === userCoupon.couponId)
  const stillValid = coupon
    ? new Date(coupon.validTo).getTime() >= now.getTime()
    : false

  return {
    ...userCoupon,
    status: stillValid ? 'AVAILABLE' : 'EXPIRED',
    orderId: undefined,
    usedAt: undefined,
  }
}
