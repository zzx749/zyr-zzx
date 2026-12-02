import { isExpired } from './dates'
import type { Order, PersistedStateV1, UserCoupon } from './types'

export interface ExpiryResult {
  state: PersistedStateV1
  changed: boolean
  expiredOrderIds: string[]
}

/**
 * 清理超过 15 分钟未支付的订单。
 *
 * 这是纯数据迁移函数：订单变为已取消、优惠券恢复、库存占用随订单状态自动释放。
 * 应用初始化、订单列表和库存校验前都应执行一次，不能只依赖页面定时器。
 */
export function expirePendingPaymentOrders(
  state: PersistedStateV1,
  now: Date = new Date(),
): ExpiryResult {
  const expiredOrderIds: string[] = []
  const expiredOrderIdSet = new Set<string>()

  const orders = state.orders.map((order) => {
    if (
      order.status !== 'PENDING_PAYMENT' ||
      !isExpired(order.expiresAt, now)
    ) {
      return order
    }

    expiredOrderIds.push(order.id)
    expiredOrderIdSet.add(order.id)
    const cancelledAt = now.toISOString()

    return {
      ...order,
      status: 'CANCELLED',
      expiresAt: undefined,
      cancellation: {
        reason: '支付超时，系统自动取消',
        cancelledAt,
        refundedCents: 0,
      },
      events: [
        ...order.events,
        {
          id: `event-expired-${order.id}`,
          type: 'EXPIRED',
          actor: 'SYSTEM',
          at: cancelledAt,
          note: '订单创建后 15 分钟内未支付，库存与优惠券已释放。',
        },
      ],
      updatedAt: cancelledAt,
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

function restoreLockedCoupon(
  userCoupon: UserCoupon,
  state: PersistedStateV1,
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
