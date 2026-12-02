import {
  getBlockingReservations,
  getFreeUnits,
  isUnitFree,
} from '@/domain/availability'
import {
  getPaymentExpiresAt,
  getRentalDays,
  todayString,
  validateRentalRange,
} from '@/domain/dates'
import { expirePendingPaymentOrders } from '@/domain/orderExpiry'
import { canCancel } from '@/domain/orderState'
import { calculateQuote } from '@/domain/pricing'
import type {
  Coupon,
  ExtensionRequest,
  Order,
  PersistedStateV1,
  PriceQuote,
  RenterInfo,
  UserCoupon,
} from '@/domain/types'
import { createId, createOrderNo } from '@/lib/id'

export class OrderError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OrderError'
  }
}

export interface CreateOrderInput {
  userId: string
  bikeModelId: string
  pickupStoreId: string
  returnStoreId: string
  startDate: string
  endDate: string
  insuranceSelected: boolean
  couponId?: string
  renter: RenterInfo
}

function nowIso(now: Date): string {
  return now.toISOString()
}

function touch(state: PersistedStateV1, orders: Order[], userCoupons = state.userCoupons): PersistedStateV1 {
  return {
    ...state,
    orders,
    userCoupons,
    updatedAt: nowIso(new Date()),
  }
}

function getOrderOrThrow(state: PersistedStateV1, orderId: string, userId: string): Order {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.userId !== userId) throw new OrderError('无权操作该订单。')
  return order
}

function replaceOrder(orders: Order[], nextOrder: Order): Order[] {
  return orders.map((order) => (order.id === nextOrder.id ? nextOrder : order))
}

function addEvent(
  order: Order,
  type: Order['events'][number]['type'],
  actor: Order['events'][number]['actor'],
  at: string,
  note?: string,
): Order {
  return {
    ...order,
    events: [
      ...order.events,
      { id: createId('event'), type, actor, at, note },
    ],
    updatedAt: at,
  }
}

function restoreCouponForOrder(
  state: PersistedStateV1,
  order: Order,
  now: Date,
): UserCoupon[] {
  return state.userCoupons.map((userCoupon) => {
    if (userCoupon.orderId !== order.id) return userCoupon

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
  })
}

function buildQuoteWithFrozenCoupon(
  base: PriceQuote,
  couponDiscountCents: number,
): PriceQuote {
  const discount = Math.max(
    0,
    Math.min(couponDiscountCents, base.rentSubtotalCents),
  )
  const amountDueCents = Math.max(0, base.amountDueCents - discount)

  return {
    ...base,
    couponDiscountCents: discount,
    amountDueCents,
    totalChargeCents: amountDueCents + base.depositCents,
  }
}

export function createOrder(
  state: PersistedStateV1,
  input: CreateOrderInput,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const user = state.users.find((item) => item.id === input.userId)
  if (!user) throw new OrderError('请先登录后再提交订单。')

  const bike = state.bikes.find((item) => item.id === input.bikeModelId)
  if (!bike || bike.status !== 'ACTIVE') {
    throw new OrderError('该车型暂不可租。')
  }

  const range = validateRentalRange(input.startDate, input.endDate, now)
  if (!range.valid) throw new OrderError(range.message ?? '租期无效。')

  const pickupStore = state.stores.find((item) => item.id === input.pickupStoreId)
  const returnStore = state.stores.find((item) => item.id === input.returnStoreId)
  if (!pickupStore || !returnStore) throw new OrderError('请选择有效的取还车门店。')

  let coupon: Coupon | undefined
  let userCoupon: UserCoupon | undefined

  if (input.couponId) {
    userCoupon = state.userCoupons.find(
      (item) =>
        item.userId === input.userId &&
        item.couponId === input.couponId &&
        item.status === 'AVAILABLE',
    )
    if (!userCoupon) throw new OrderError('该优惠券当前不可用。')
    coupon = state.coupons.find((item) => item.id === input.couponId)
    if (!coupon) throw new OrderError('优惠券不存在。')
  }

  const quote = calculateQuote({
    bike,
    rentalDays: range.days,
    insuranceSelected: input.insuranceSelected,
    isOneWay: input.pickupStoreId !== input.returnStoreId,
    coupon: coupon ?? null,
    now,
  })

  if (coupon && quote.couponDiscountCents <= 0) {
    throw new OrderError('该优惠券不满足当前订单的使用条件。')
  }

  const freeUnits = getFreeUnits({
    modelId: bike.id,
    storeId: input.pickupStoreId,
    startDate: input.startDate,
    endDate: input.endDate,
    units: state.units,
    stores: state.stores,
    orders: state.orders,
    seedReservations: state.seedReservations,
    now,
  })

  if (freeUnits.length === 0) {
    throw new OrderError('该门店在所选日期已租满，请更换日期或门店。')
  }

  const timestamp = nowIso(now)
  const order: Order = {
    id: createId('order'),
    orderNo: createOrderNo(now, state.orders.length + 1),
    userId: input.userId,
    ownerId: bike.ownerId,
    campusId: bike.campusId,
    bikeModelId: bike.id,
    unitId: freeUnits[0].id,
    startDate: input.startDate,
    endDate: input.endDate,
    rentalDays: range.days,
    pickupStoreId: input.pickupStoreId,
    returnStoreId: input.returnStoreId,
    status: 'PENDING_PAYMENT',
    renter: input.renter,
    quote,
    couponId: coupon?.id,
    payment: {
      method: 'MOCK',
      status: 'UNPAID',
      amountPaidCents: 0,
      refundedCents: 0,
    },
    depositStatus: 'PENDING',
    expiresAt: getPaymentExpiresAt(now),
    extensionRequests: [],
    events: [
      {
        id: createId('event'),
        type: 'CREATED',
        actor: 'USER',
        at: timestamp,
      },
    ],
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  const userCoupons = userCoupon
    ? state.userCoupons.map((item) =>
        item.id === userCoupon.id
          ? { ...item, status: 'LOCKED' as const, orderId: order.id }
          : item,
      )
    : state.userCoupons

  return {
    state: touch(state, [order, ...state.orders], userCoupons),
    order,
  }
}

export function payOrder(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const expiry = expirePendingPaymentOrders(state, now)
  const currentState = expiry.state
  const order = getOrderOrThrow(currentState, orderId, userId)

  if (order.status !== 'PENDING_PAYMENT') {
    throw new OrderError(
      order.status === 'CANCELLED'
        ? '订单已取消或支付超时，无法继续支付。'
        : '该订单无需再次支付。',
    )
  }

  const timestamp = nowIso(now)
  const paidOrder = addEvent(
    {
      ...order,
      status: 'PENDING_CONFIRMATION',
      expiresAt: undefined,
      payment: {
        ...order.payment,
        status: 'PAID',
        amountPaidCents: order.quote.totalChargeCents,
        paidAt: timestamp,
      },
      depositStatus: 'PAID',
    },
    'PAID',
    'USER',
    timestamp,
    `模拟支付 ${order.quote.totalChargeCents / 100} 元`,
  )

  const userCoupons = currentState.userCoupons.map((userCoupon) => {
    if (
      order.couponId &&
      userCoupon.userId === userId &&
      userCoupon.couponId === order.couponId &&
      userCoupon.orderId === order.id
    ) {
      return {
        ...userCoupon,
        status: 'USED' as const,
        usedAt: timestamp,
      }
    }
    return userCoupon
  })

  return {
    state: touch(currentState, replaceOrder(currentState.orders, paidOrder), userCoupons),
    order: paidOrder,
  }
}

export function cancelOrder(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
  reason: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = getOrderOrThrow(state, orderId, userId)
  if (!canCancel(order.status)) {
    throw new OrderError('当前订单状态不允许取消。取车后请申请提前还车。')
  }

  const timestamp = nowIso(now)
  const refundedCents =
    order.payment.status === 'PAID' ? order.payment.amountPaidCents : 0

  const cancelledOrder = addEvent(
    {
      ...order,
      status: 'CANCELLED',
      expiresAt: undefined,
      cancellation: {
        reason: reason || '用户取消',
        cancelledAt: timestamp,
        refundedCents,
      },
      payment: {
        ...order.payment,
        status: refundedCents > 0 ? 'REFUNDED' : 'UNPAID',
        refundedCents,
      },
      depositStatus: refundedCents > 0 ? 'REFUNDED' : 'PENDING',
    },
    'CANCELLED',
    'USER',
    timestamp,
    reason || '用户取消订单',
  )

  return {
    state: touch(
      state,
      replaceOrder(state.orders, cancelledOrder),
      restoreCouponForOrder(state, order, now),
    ),
    order: cancelledOrder,
  }
}

export function confirmOrder(
  state: PersistedStateV1,
  orderId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.status !== 'PENDING_CONFIRMATION') {
    throw new OrderError('只有待确认订单可以确认。')
  }

  const timestamp = nowIso(now)
  const nextOrder = addEvent(
    { ...order, status: 'AWAITING_PICKUP' },
    'CONFIRMED',
    'STORE',
    timestamp,
    '车主已确认订单',
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function pickupOrder(
  state: PersistedStateV1,
  orderId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.status !== 'AWAITING_PICKUP') {
    throw new OrderError('只有待取车订单可以确认取车。')
  }
  if (todayString(now) < order.startDate) {
    throw new OrderError(`未到取车日期，请于 ${order.startDate} 或之后取车。`)
  }

  const timestamp = nowIso(now)
  const nextOrder = addEvent(
    { ...order, status: 'IN_USE' },
    'PICKED_UP',
    'STORE',
    timestamp,
    '车主已确认交车',
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function returnOrder(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = getOrderOrThrow(state, orderId, userId)
  if (order.status !== 'IN_USE') {
    throw new OrderError('只有租赁中的订单可以归还车辆。')
  }

  return completeReturn(state, order, now, false)
}

function completeReturn(
  state: PersistedStateV1,
  order: Order,
  now: Date,
  isEarly: boolean,
): { state: PersistedStateV1; order: Order } {
  const timestamp = nowIso(now)
  const earlyReturnRequest = order.earlyReturnRequest
    ? {
        ...order.earlyReturnRequest,
        status: 'APPROVED' as const,
        resolvedAt: timestamp,
      }
    : undefined

  const extensionRequests = order.extensionRequests.map((request) =>
    request.status === 'PENDING'
      ? { ...request, status: 'CANCELLED' as const, resolvedAt: timestamp }
      : request,
  )

  const nextOrder = addEvent(
    {
      ...order,
      status: 'COMPLETED',
      depositStatus: 'REFUNDED',
      earlyReturnRequest,
      extensionRequests,
      returnInfo: {
        returnedAt: timestamp,
        storeId: order.returnStoreId,
        isEarly: isEarly || todayString(now) < order.endDate,
      },
    },
    isEarly ? 'EARLY_RETURN_APPROVED' : 'RETURNED',
    'STORE',
    timestamp,
    isEarly ? '提前还车完成，押金模拟退还' : '车辆已归还，押金模拟退还',
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function requestExtension(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
  newEndDate: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order; request: ExtensionRequest } {
  const order = getOrderOrThrow(state, orderId, userId)
  if (order.status !== 'IN_USE') throw new OrderError('只有租赁中的订单可以续租。')
  if (todayString(now) >= order.endDate) {
    throw new OrderError('当前租期已结束，无法续租。')
  }
  if (newEndDate <= order.endDate) {
    throw new OrderError('新的结束日期必须晚于原结束日期。')
  }
  if (order.extensionRequests.some((item) => item.status === 'PENDING')) {
    throw new OrderError('已有待审核的续租申请，请等待门店处理。')
  }

  const newDays = getRentalDays(order.startDate, newEndDate)
  if (newDays > 90) throw new OrderError('续租后总租期不能超过 90 天。')

  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  if (!bike) throw new OrderError('车型不存在。')

  const reservations = getBlockingReservations(
    state.orders.filter((item) => item.id !== order.id),
    state.seedReservations,
    now,
  )
  if (!isUnitFree(order.unitId, order.endDate, newEndDate, reservations)) {
    throw new OrderError('该车辆在延长后的日期内不可用，请选择其他日期。')
  }

  const baseQuote = calculateQuote({
    bike,
    rentalDays: newDays,
    insuranceSelected: order.quote.insuranceSelected,
    isOneWay: order.pickupStoreId !== order.returnStoreId,
    coupon: null,
    now,
  })
  const newQuote = buildQuoteWithFrozenCoupon(
    baseQuote,
    order.quote.couponDiscountCents,
  )

  const timestamp = nowIso(now)
  const request: ExtensionRequest = {
    id: createId('extension'),
    oldEndDate: order.endDate,
    newEndDate,
    rentDeltaCents: newQuote.rentSubtotalCents - order.quote.rentSubtotalCents,
    insuranceDeltaCents:
      newQuote.insuranceCents - order.quote.insuranceCents,
    adjustmentCents: newQuote.amountDueCents - order.quote.amountDueCents,
    newQuote,
    status: 'PENDING',
    requestedAt: timestamp,
  }

  const nextOrder = addEvent(
    {
      ...order,
      extensionRequests: [...order.extensionRequests, request],
    },
    'EXTENSION_REQUESTED',
    'USER',
    timestamp,
    `申请续租至 ${newEndDate}`,
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
    request,
  }
}

export function approveExtension(
  state: PersistedStateV1,
  orderId: string,
  requestId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.status !== 'IN_USE') throw new OrderError('订单不在租赁中。')

  const request = order.extensionRequests.find((item) => item.id === requestId)
  if (!request || request.status !== 'PENDING') {
    throw new OrderError('续租申请不存在或已处理。')
  }

  const reservations = getBlockingReservations(
    state.orders.filter((item) => item.id !== order.id),
    state.seedReservations,
    now,
  )
  if (!isUnitFree(order.unitId, request.oldEndDate, request.newEndDate, reservations)) {
    throw new OrderError('该车辆在延长后的日期内已被占用，无法通过续租。')
  }

  const timestamp = nowIso(now)
  const positiveAdjustment = Math.max(0, request.adjustmentCents)
  const negativeAdjustment = Math.max(0, -request.adjustmentCents)

  const nextOrder = addEvent(
    {
      ...order,
      endDate: request.newEndDate,
      rentalDays: getRentalDays(order.startDate, request.newEndDate),
      quote: request.newQuote,
      payment: {
        ...order.payment,
        amountPaidCents: order.payment.amountPaidCents + positiveAdjustment,
        refundedCents: order.payment.refundedCents + negativeAdjustment,
      },
      extensionRequests: order.extensionRequests.map((item) =>
        item.id === requestId
          ? { ...item, status: 'APPROVED' as const, resolvedAt: timestamp }
          : item,
      ),
    },
    'EXTENSION_APPROVED',
    'STORE',
    timestamp,
    `续租至 ${request.newEndDate}，调整金额 ${request.adjustmentCents / 100} 元`,
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function confirmReturnByStore(
  state: PersistedStateV1,
  orderId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.status !== 'IN_USE' && order.status !== 'RETURN_REQUESTED') {
    throw new OrderError('当前订单没有待确认的还车申请。')
  }

  return completeReturn(state, order, now, false)
}

export function requestEarlyReturn(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = getOrderOrThrow(state, orderId, userId)
  if (order.status !== 'IN_USE') {
    throw new OrderError('只有租赁中的订单可以申请还车。')
  }
  if (order.earlyReturnRequest?.status === 'PENDING') {
    throw new OrderError('已有待审核的提前还车申请。')
  }

  const timestamp = nowIso(now)
  const nextOrder = addEvent(
    {
      ...order,
      status: 'RETURN_REQUESTED',
      earlyReturnRequest: {
        id: createId('early-return'),
        requestedAt: timestamp,
        expectedReturnAt: timestamp,
        settlementNote: '押金退还，未使用租金不退，无违约金（演示规则）。',
        status: 'PENDING',
        photos: [],
        isEarly: todayString(now) < order.endDate,
      },
    },
    'EARLY_RETURN_REQUESTED',
    'USER',
    timestamp,
    '提交还车申请',
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function approveEarlyReturn(
  state: PersistedStateV1,
  orderId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.status !== 'IN_USE' && order.status !== 'RETURN_REQUESTED') {
    throw new OrderError('订单不在可还车状态。')
  }
  if (order.earlyReturnRequest?.status !== 'PENDING') {
    throw new OrderError('没有待审核的提前还车申请。')
  }

  return completeReturn(state, order, now, true)
}

export function claimCoupon(
  state: PersistedStateV1,
  userId: string,
  couponId: string,
  now: Date = new Date(),
): PersistedStateV1 {
  const coupon = state.coupons.find((item) => item.id === couponId)
  if (!coupon) throw new OrderError('优惠券不存在。')

  const existingCount = state.userCoupons.filter(
    (item) => item.userId === userId && item.couponId === couponId,
  ).length

  if (existingCount >= coupon.perUserLimit) {
    throw new OrderError('你已领取过该优惠券。')
  }

  const userCoupon: UserCoupon = {
    id: createId('user-coupon'),
    userId,
    couponId,
    status: 'AVAILABLE',
    claimedAt: nowIso(now),
  }

  return {
    ...state,
    userCoupons: [...state.userCoupons, userCoupon],
    updatedAt: nowIso(now),
  }
}

export function getOrderForUser(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
): Order | undefined {
  return state.orders.find(
    (order) => order.id === orderId && order.userId === userId,
  )
}

export function getOrdersForUser(
  state: PersistedStateV1,
  userId: string,
): Order[] {
  return state.orders
    .filter((order) => order.userId === userId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
}
