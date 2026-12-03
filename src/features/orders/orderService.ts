import {
  getBlockingReservations,
  getFreeUnits,
  getVehicleAvailability,
  isModelFree,
  isRangeWithinListing,
} from '@/domain/availability'
import {
  getPaymentExpiresAt,
  getRentalDays,
  todayString,
  validateRentalRange,
} from '@/domain/dates'
import { expirePendingPaymentOrders } from '@/domain/orderExpiry'
import { canCancel } from '@/domain/orderState'
import { getOrderPricing } from '@/domain/orderPricing'
import { calculateQuote, createOrderPricingSnapshot } from '@/domain/pricing'
import { calculateReturnSettlement } from '@/domain/returnSettlement'
import { PAYMENT_WINDOW_MINUTES } from '@/domain/rentalConfig'
import {
  formatShanghaiDateTime,
  getShanghaiDateString,
  isPaymentDeadlineReached,
  validateRentalWindow,
} from '@/domain/rentalTime'
import type {
  Coupon,
  ExtensionRequest,
  Order,
  PersistedStateV1,
  PriceQuote,
  RenterInfo,
  ReturnSettlement,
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
  /** 旧门店字段仅用于兼容历史订单，C2C 预约无需填写。 */
  pickupStoreId?: string
  returnStoreId?: string
  startDate: string
  endDate: string
  insuranceSelected: boolean
  couponId?: string
  renter: RenterInfo
}

export interface CreateRentalRequestInput {
  userId: string
  bikeModelId: string
  startAt: string
  endAt: string
  /** 租客确认的套餐组合；缺失时仅使用系统推荐。 */
  selectedPlanId?: string
  insuranceSelected: boolean
  couponId?: string
  renter: RenterInfo
}

export interface HandoverInput {
  actorId: string
  photos?: string[]
  note?: string
}

export interface ReturnConfirmInput extends HandoverInput {
  /** 订单完成时冻结的佣金比例（0–1）。 */
  commissionRate: number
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
  if (user.studentVerification.status !== 'APPROVED') {
    throw new OrderError('请先完成学生身份认证后再预约车辆。')
  }

  const bike = state.bikes.find((item) => item.id === input.bikeModelId)
  if (
    !bike ||
    bike.status !== 'ACTIVE' ||
    bike.listingStatus !== 'PUBLISHED'
  ) {
    throw new OrderError('该车辆暂不可租。')
  }
  if (bike.ownerId === input.userId) {
    throw new OrderError('不能预约自己发布的车辆。')
  }
  const campus = state.campuses.find((item) => item.id === bike.campusId)
  if (!campus || campus.status !== 'ACTIVE') {
    throw new OrderError('该校园当前暂停运营，暂不可预约。')
  }

  const range = validateRentalRange(input.startDate, input.endDate, now)
  if (!range.valid) throw new OrderError(range.message ?? '租期无效。')
  if (range.days < bike.minRentalDays) {
    throw new OrderError(`该车辆最短租期为 ${bike.minRentalDays} 天。`)
  }
  if (range.days > bike.maxRentalDays) {
    throw new OrderError(`该车辆最长租期为 ${bike.maxRentalDays} 天。`)
  }
  if (!isRangeWithinListing(bike, input.startDate, input.endDate)) {
    throw new OrderError('所选日期不在车主设置的可租时间内。')
  }

  // 旧门店字段仅在双方都提供时校验，C2C 预约不再要求平台门店。
  const pickupStore = input.pickupStoreId
    ? state.stores.find((item) => item.id === input.pickupStoreId)
    : undefined
  const returnStore = input.returnStoreId
    ? state.stores.find((item) => item.id === input.returnStoreId)
    : undefined
  if (input.pickupStoreId && !pickupStore) {
    throw new OrderError('取车门店不存在。')
  }
  if (input.returnStoreId && !returnStore) {
    throw new OrderError('还车门店不存在。')
  }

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
    isOneWay: Boolean(
      input.pickupStoreId &&
        input.returnStoreId &&
        input.pickupStoreId !== input.returnStoreId,
    ),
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
    throw new OrderError('该车辆在所选日期已被预订，请更换日期。')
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

/**
 * 新流程：租客提交预约申请。
 * 不设置 acceptedAt / paymentDeadline，不占用车辆时间段；
 * 未接受申请之间允许并存。
 */
export function createRentalRequest(
  state: PersistedStateV1,
  input: CreateRentalRequestInput,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const user = state.users.find((item) => item.id === input.userId)
  if (!user) throw new OrderError('请先登录后再提交预约申请。')
  if (user.studentVerification.status !== 'APPROVED') {
    throw new OrderError('请先完成学生身份认证后再预约车辆。')
  }

  const bike = state.bikes.find((item) => item.id === input.bikeModelId)
  if (
    !bike ||
    bike.status !== 'ACTIVE' ||
    bike.listingStatus !== 'PUBLISHED'
  ) {
    throw new OrderError('该车辆暂不可租。')
  }
  if (bike.ownerId === input.userId) {
    throw new OrderError('不能预约自己发布的车辆。')
  }
  const campus = state.campuses.find((item) => item.id === bike.campusId)
  if (!campus || campus.status !== 'ACTIVE') {
    throw new OrderError('该校园当前暂停运营，暂不可预约。')
  }

  const window = validateRentalWindow(input.startAt, input.endAt)
  if (!window.valid || window.minutes < 60) {
    throw new OrderError(window.message ?? '预约时间无效，最短租赁 60 分钟。')
  }
  if (Date.parse(input.startAt) <= now.getTime()) {
    throw new OrderError('预约开始时间必须晚于当前时间。')
  }
  if (!input.selectedPlanId) {
    throw new OrderError('请先选择套餐方案。')
  }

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

  const pricing = createOrderPricingSnapshot({
    startAt: input.startAt,
    endAt: input.endAt,
    bike,
    insuranceSelected: input.insuranceSelected,
    coupon: coupon ?? null,
    selectedPlanId: input.selectedPlanId,
    now,
  })
  if (!pricing.ok) {
    throw new OrderError(
      pricing.reason === 'INVALID_SELECTED_PLAN'
        ? '所选套餐方案已失效，请重新选择。'
        : pricing.message,
    )
  }
  if (coupon && pricing.quote.couponDiscountCents <= 0) {
    throw new OrderError('该优惠券不满足当前订单的使用条件。')
  }

  const availability = getVehicleAvailability({
    modelId: bike.id,
    startAt: input.startAt,
    endAt: input.endAt,
    orders: state.orders,
    now,
  })
  if (!availability.available) {
    if (availability.reason === 'TIME_CONFLICT') {
      throw new OrderError('所选时间段已被其他有效订单占用，请选择其他时间。')
    }
    if (availability.reason === 'UNRESOLVED_ORDER_TIME') {
      throw new OrderError(
        '存在无法判断时间的历史订单，当前暂不可自动预约，请联系运营人员。',
      )
    }
    throw new OrderError('预约时间无效。')
  }

  const startDate = getShanghaiDateString(input.startAt)
  const endDate = getShanghaiDateString(input.endAt)
  if (!startDate || !endDate) throw new OrderError('预约时间格式无效。')

  const timestamp = nowIso(now)
  const unit = state.units.find((item) => item.modelId === bike.id)
  const quote = pricing.quote
  const order: Order = {
    id: createId('order'),
    orderNo: createOrderNo(now, state.orders.length + 1),
    userId: input.userId,
    ownerId: bike.ownerId,
    campusId: bike.campusId,
    bikeModelId: bike.id,
    unitId: unit?.id ?? bike.id,
    startDate,
    endDate,
    rentalDays: Math.ceil(window.minutes / 1440),
    startAt: input.startAt,
    endAt: input.endAt,
    rentalPlan: quote.rentalPlan,
    pricingSnapshot: quote,
    quote,
    status: 'PENDING_OWNER_ACCEPTANCE',
    schemaVersion: 2,
    renter: input.renter,
    couponId: coupon?.id,
    payment: {
      method: 'MOCK',
      status: 'UNPAID',
      amountPaidCents: 0,
      refundedCents: 0,
    },
    depositStatus: 'PENDING',
    extensionRequests: [],
    events: [
      {
        id: createId('event'),
        type: 'CREATED',
        actor: 'USER',
        at: timestamp,
        note: '预约申请已提交，等待车主接受',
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

/**
 * 新流程：车主接受预约申请。
 * 必须在接受时重新检查精确时间冲突，并一次性写入 acceptedAt / paymentDeadline。
 */
export function acceptRentalRequest(
  state: PersistedStateV1,
  orderId: string,
  actorId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.schemaVersion !== 2) {
    throw new OrderError('历史订单不能使用新的接受流程。')
  }
  if (order.ownerId !== actorId) {
    throw new OrderError('只有该车辆的车主可以处理预约申请。')
  }
  if (order.status !== 'PENDING_OWNER_ACCEPTANCE') {
    throw new OrderError('该预约申请已处理或当前状态不允许接受。')
  }
  if (!order.startAt || !order.endAt) {
    throw new OrderError('订单缺少预约时间，无法接受。')
  }

  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  if (
    !bike ||
    bike.status !== 'ACTIVE' ||
    bike.listingStatus !== 'PUBLISHED'
  ) {
    throw new OrderError('车辆当前不可出租，无法接受该预约。')
  }
  const campus = state.campuses.find((item) => item.id === order.campusId)
  if (!campus || campus.status !== 'ACTIVE') {
    throw new OrderError('所属校园当前暂停运营，无法接受预约。')
  }

  const availability = getVehicleAvailability({
    modelId: order.bikeModelId,
    startAt: order.startAt,
    endAt: order.endAt,
    orders: state.orders,
    excludeOrderId: order.id,
    now,
  })
  if (!availability.available) {
    if (availability.reason === 'TIME_CONFLICT') {
      throw new OrderError(
        '该时间段已被其他有效订单占用，无法接受本次预约。',
      )
    }
    if (availability.reason === 'UNRESOLVED_ORDER_TIME') {
      throw new OrderError(
        '存在无法判断时间的历史订单，暂不能确认该时间段。',
      )
    }
    throw new OrderError('预约时间无效，无法接受。')
  }

  const timestamp = nowIso(now)
  const paymentDeadline = new Date(
    now.getTime() + PAYMENT_WINDOW_MINUTES * 60_000,
  ).toISOString()

  const nextOrder = addEvent(
    {
      ...order,
      status: 'PENDING_PAYMENT',
      acceptedAt: timestamp,
      paymentDeadline,
      expiresAt: undefined,
    },
    'CONFIRMED',
    'OWNER',
    timestamp,
    `车主已接受预约，请在 ${PAYMENT_WINDOW_MINUTES} 分钟内完成支付`,
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

/** 新流程：车主拒绝尚未接受的预约申请。 */
export function rejectRentalRequest(
  state: PersistedStateV1,
  orderId: string,
  actorId: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (order.schemaVersion !== 2) {
    throw new OrderError('历史订单不能使用新的拒绝流程。')
  }
  if (order.ownerId !== actorId) {
    throw new OrderError('只有该车辆的车主可以处理预约申请。')
  }
  if (order.status !== 'PENDING_OWNER_ACCEPTANCE') {
    throw new OrderError('该预约申请已处理或当前状态不允许拒绝。')
  }

  const timestamp = nowIso(now)
  const nextOrder = addEvent(
    {
      ...order,
      status: 'REJECTED',
      rejectedAt: timestamp,
    },
    'REJECTED',
    'OWNER',
    timestamp,
    '车主拒绝了本次预约申请',
  )

  return {
    state: touch(
      state,
      replaceOrder(state.orders, nextOrder),
      restoreCouponForOrder(state, order, now),
    ),
    order: nextOrder,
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
    if (order.status === 'PENDING_OWNER_ACCEPTANCE') {
      throw new OrderError('车主尚未接受预约申请，暂不能支付。')
    }
    if (order.status === 'REJECTED') {
      throw new OrderError('车主已拒绝该预约申请，无法支付。')
    }
    if (order.status === 'PAYMENT_EXPIRED') {
      throw new OrderError('支付已超时，预约时间段已释放。')
    }
    throw new OrderError(
      order.status === 'CANCELLED'
        ? '订单已取消或支付超时，无法继续支付。'
        : '该订单无需再次支付。',
    )
  }

  const timestamp = nowIso(now)
  const pricing = getOrderPricing(order)
  const isNewFlow = order.schemaVersion === 2

  if (isNewFlow) {
    if (!order.acceptedAt || !order.paymentDeadline) {
      throw new OrderError('车主尚未完成接受流程，暂不能支付。')
    }
    if (isPaymentDeadlineReached(order.paymentDeadline, now)) {
      throw new OrderError('支付截止时间已过，预约时间段已释放。')
    }
    if (order.payment.status !== 'UNPAID') {
      throw new OrderError('订单已支付，不能重复支付。')
    }
  }

  const paidOrder = addEvent(
    {
      ...order,
      status: isNewFlow ? 'AWAITING_PICKUP' : 'PENDING_CONFIRMATION',
      expiresAt: undefined,
      payment: {
        ...order.payment,
        status: 'PAID',
        amountPaidCents: pricing.totalChargeCents,
        paidAt: timestamp,
      },
      depositStatus: 'PAID',
    },
    'PAID',
    'USER',
    timestamp,
    `模拟支付 ${pricing.totalChargeCents / 100} 元`,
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
  actorId?: string,
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (actorId && order.ownerId !== actorId) {
    throw new OrderError('只有该车辆的车主可以处理租赁申请。')
  }
  if (order.status !== 'PENDING_CONFIRMATION') {
    throw new OrderError('只有待确认订单可以确认。')
  }

  const timestamp = nowIso(now)
  const nextOrder = addEvent(
    { ...order, status: 'AWAITING_PICKUP' },
    'CONFIRMED',
    'OWNER',
    timestamp,
    '车主已接受租赁申请',
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function pickupOrder(
  state: PersistedStateV1,
  orderId: string,
  handover?: HandoverInput,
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

  const isOwner = handover?.actorId === order.ownerId
  const isTenant = handover?.actorId === order.userId
  if (handover?.actorId && !isOwner && !isTenant) {
    throw new OrderError('无权确认该订单的取车交接。')
  }

  const timestamp = nowIso(now)
  const nextOrder = addEvent(
    {
      ...order,
      status: 'IN_USE',
      handover: {
        ...order.handover,
        pickup: {
          photos: handover?.photos ?? [],
          note: handover?.note?.trim() || undefined,
          confirmedAt: timestamp,
          confirmedBy: isOwner ? 'OWNER' : 'TENANT',
        },
      },
    },
    'PICKED_UP',
    isOwner ? 'OWNER' : 'USER',
    timestamp,
    isOwner ? '车主确认交车' : '租客确认取车',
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
  if (order.schemaVersion === 2) {
    throw new OrderError('请先提交还车申请，等待车主确认交接。')
  }
  if (order.status !== 'IN_USE') {
    throw new OrderError('只有租赁中的订单可以归还车辆。')
  }

  return completeReturn(state, order, now, false, 0)
}

function completeReturn(
  state: PersistedStateV1,
  order: Order,
  now: Date,
  isEarly: boolean,
  commissionRate: number,
  handover?: HandoverInput,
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

  const settledAmount = Math.max(0, order.quote.amountDueCents)
  const safeRate = Math.min(1, Math.max(0, commissionRate))
  const commissionCents = Math.round(settledAmount * safeRate)
  const ownerReceivableCents = Math.max(0, settledAmount - commissionCents)
  const isNewFlow = order.schemaVersion === 2

  let returnSettlement: ReturnSettlement | undefined
  if (isNewFlow) {
    if (!order.endAt || !order.actualEndAt) {
      throw new OrderError('订单缺少约定结束时间或实际归还时间，无法完成还车。')
    }
    const bike = state.bikes.find((item) => item.id === order.bikeModelId)
    try {
      returnSettlement = calculateReturnSettlement({
        agreedEndAt: order.endAt,
        actualEndAt: order.actualEndAt,
        hourlyCents: bike?.pricing.hourlyCents,
        now,
      })
    } catch (error) {
      throw new OrderError(
        error instanceof Error
          ? `还车时间无效：${error.message}`
          : '还车时间无效，无法结算。',
      )
    }
  }

  const effectiveIsEarly =
    isNewFlow && order.endAt && order.actualEndAt
      ? Date.parse(order.actualEndAt) < Date.parse(order.endAt)
      : isEarly || todayString(now) < order.endDate
  const eventIsEarly = isNewFlow ? effectiveIsEarly : isEarly

  const nextOrder = addEvent(
    {
      ...order,
      status: 'COMPLETED',
      depositStatus: 'REFUNDED',
      earlyReturnRequest,
      extensionRequests,
      commissionCents,
      ownerReceivableCents,
      ...(isNewFlow ? { returnSettlement } : {}),
      returnInfo: {
        returnedAt: timestamp,
        storeId: order.returnStoreId,
        isEarly: effectiveIsEarly,
      },
      handover: handover
        ? {
            ...order.handover,
            return: {
              photos: handover.photos ?? [],
              note: handover.note?.trim() || undefined,
              confirmedAt: timestamp,
              confirmedBy:
                handover.actorId === order.ownerId ? 'OWNER' : 'TENANT',
            },
          }
        : order.handover,
    },
    eventIsEarly ? 'EARLY_RETURN_APPROVED' : 'RETURNED',
    handover?.actorId === order.ownerId ? 'OWNER' : 'USER',
    timestamp,
    eventIsEarly ? '提前还车完成，押金模拟退还' : '车辆已归还，押金模拟退还',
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
  newEndAt?: string,
): { state: PersistedStateV1; order: Order; request: ExtensionRequest } {
  const order = getOrderOrThrow(state, orderId, userId)
  if (order.status !== 'IN_USE') throw new OrderError('只有租赁中的订单可以续租。')
  if (order.extensionRequests.some((item) => item.status === 'PENDING')) {
    throw new OrderError('已有待审核的续租申请，请等待车主处理。')
  }

  const bike = state.bikes.find((item) => item.id === order.bikeModelId)
  if (!bike) throw new OrderError('车型不存在。')

  let effectiveNewEndDate = newEndDate
  let oldEndAt: string | undefined
  let preciseNewEndAt: string | undefined

  if (order.schemaVersion === 2) {
    if (!order.startAt || !order.endAt) {
      throw new OrderError('订单缺少精确时间，无法续租。')
    }
    if (!newEndAt) {
      throw new OrderError('请选择精确的续租结束时间。')
    }
    if (Date.parse(newEndAt) <= Date.parse(order.endAt)) {
      throw new OrderError('新的结束时间必须晚于原结束时间。')
    }
    const extensionWindow = validateRentalWindow(order.endAt, newEndAt)
    if (!extensionWindow.valid) {
      throw new OrderError(
        extensionWindow.message ?? '续租结束时间无效。',
      )
    }
    if (extensionWindow.minutes < 60) {
      throw new OrderError('续租新增时长至少为 60 分钟。')
    }
    if (now.getTime() >= Date.parse(order.endAt)) {
      throw new OrderError('当前租期已结束，无法续租。')
    }

    const availability = getVehicleAvailability({
      modelId: order.bikeModelId,
      startAt: order.endAt,
      endAt: newEndAt,
      orders: state.orders,
      excludeOrderId: order.id,
      now,
    })
    if (!availability.available) {
      if (availability.reason === 'TIME_CONFLICT') {
        throw new OrderError('续租新增时间段已被其他有效订单占用。')
      }
      if (availability.reason === 'UNRESOLVED_ORDER_TIME') {
        throw new OrderError(
          '存在无法判断时间的历史订单，暂不可自动续租。',
        )
      }
      throw new OrderError('续租新增时间段无效。')
    }

    const derivedEndDate = getShanghaiDateString(newEndAt)
    if (!derivedEndDate) {
      throw new OrderError('续租结束时间格式无效。')
    }
    effectiveNewEndDate = derivedEndDate
    oldEndAt = order.endAt
    preciseNewEndAt = newEndAt
  } else {
    if (todayString(now) >= order.endDate) {
      throw new OrderError('当前租期已结束，无法续租。')
    }
    if (newEndDate <= order.endDate) {
      throw new OrderError('新的结束日期必须晚于原结束日期。')
    }
  }

  // 保留现有按天续租报价规则；同一天内延长至少按 1 天计价。
  const newDays = Math.max(
    1,
    getRentalDays(order.startDate, effectiveNewEndDate),
  )
  if (newDays > 90) throw new OrderError('续租后总租期不能超过 90 天。')

  if (order.schemaVersion !== 2) {
    const reservations = getBlockingReservations(
      state.orders.filter((item) => item.id !== order.id),
      state.seedReservations,
      now,
    )
    if (
      !isModelFree(
        order.bikeModelId,
        order.endDate,
        effectiveNewEndDate,
        reservations,
      )
    ) {
      throw new OrderError('该车辆在延长后的日期内不可用，请选择其他日期。')
    }
  }

  const currentPricing = getOrderPricing(order)
  const baseQuote = calculateQuote({
    bike,
    rentalDays: newDays,
    insuranceSelected: currentPricing.insuranceSelected,
    isOneWay:
      order.schemaVersion === 2
        ? false
        : order.pickupStoreId !== order.returnStoreId,
    coupon: null,
    now,
  })
  const newQuote = buildQuoteWithFrozenCoupon(
    baseQuote,
    currentPricing.couponDiscountCents,
  )

  const timestamp = nowIso(now)
  const request: ExtensionRequest = {
    id: createId('extension'),
    oldEndDate: order.endDate,
    newEndDate: effectiveNewEndDate,
    oldEndAt,
    newEndAt: preciseNewEndAt,
    rentDeltaCents:
      newQuote.rentSubtotalCents - currentPricing.rentSubtotalCents,
    insuranceDeltaCents:
      newQuote.insuranceCents - currentPricing.insuranceCents,
    adjustmentCents:
      newQuote.amountDueCents - currentPricing.amountDueCents,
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
    preciseNewEndAt
      ? `申请续租至 ${
          formatShanghaiDateTime(preciseNewEndAt) ?? preciseNewEndAt
        }`
      : `申请续租至 ${effectiveNewEndDate}`,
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
  actorId?: string,
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (actorId && order.ownerId !== actorId) {
    throw new OrderError('只有该车辆的车主可以审核续租申请。')
  }
  if (order.status !== 'IN_USE') throw new OrderError('订单不在租赁中。')

  const request = order.extensionRequests.find((item) => item.id === requestId)
  if (!request || request.status !== 'PENDING') {
    throw new OrderError('续租申请不存在或已处理。')
  }

  if (order.schemaVersion === 2) {
    if (!order.endAt || !request.newEndAt) {
      throw new OrderError('续租申请缺少精确时间，无法审批。')
    }
    if (request.oldEndAt && request.oldEndAt !== order.endAt) {
      throw new OrderError('原订单结束时间已变化，请重新提交续租申请。')
    }

    const availability = getVehicleAvailability({
      modelId: order.bikeModelId,
      startAt: order.endAt,
      endAt: request.newEndAt,
      orders: state.orders,
      excludeOrderId: order.id,
      now,
    })
    if (!availability.available) {
      if (availability.reason === 'TIME_CONFLICT') {
        throw new OrderError(
          '续租新增时间段已被其他有效订单占用，无法通过续租。',
        )
      }
      if (availability.reason === 'UNRESOLVED_ORDER_TIME') {
        throw new OrderError(
          '存在无法判断时间的历史订单，暂不能通过续租。',
        )
      }
      throw new OrderError('续租新增时间段无效，无法通过续租。')
    }
  } else {
    const reservations = getBlockingReservations(
      state.orders.filter((item) => item.id !== order.id),
      state.seedReservations,
      now,
    )
    if (
      !isModelFree(
        order.bikeModelId,
        request.oldEndDate,
        request.newEndDate,
        reservations,
      )
    ) {
      throw new OrderError('该车辆在延长后的日期内已被占用，无法通过续租。')
    }
  }

  const timestamp = nowIso(now)
  const positiveAdjustment = Math.max(0, request.adjustmentCents)
  const negativeAdjustment = Math.max(0, -request.adjustmentCents)
  const isNewFlow = order.schemaVersion === 2

  const nextOrder = addEvent(
    {
      ...order,
      ...(isNewFlow
        ? {
            endAt: request.newEndAt,
            endDate: request.newEndDate,
            rentalDays: Math.max(
              1,
              getRentalDays(order.startDate, request.newEndDate),
            ),
          }
        : {
            endDate: request.newEndDate,
            rentalDays: Math.max(
              1,
              getRentalDays(order.startDate, request.newEndDate),
            ),
            // 历史订单保留原有“续租报价覆盖 quote”的行为。
            quote: request.newQuote,
          }),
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
    'OWNER',
    timestamp,
    isNewFlow && request.newEndAt
      ? `续租至 ${
          formatShanghaiDateTime(request.newEndAt) ?? request.newEndAt
        }，调整金额 ${request.adjustmentCents / 100} 元`
      : `续租至 ${request.newEndDate}，调整金额 ${request.adjustmentCents / 100} 元`,
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function confirmReturnByStore(
  state: PersistedStateV1,
  orderId: string,
  input?: ReturnConfirmInput,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (input?.actorId && order.ownerId !== input.actorId) {
    throw new OrderError('只有该车辆的车主可以确认还车。')
  }
  if (order.schemaVersion === 2) {
    if (order.status !== 'RETURN_REQUESTED') {
      throw new OrderError('请等待租客提交还车申请后再确认。')
    }
    if (!order.actualEndAt) {
      throw new OrderError('订单缺少实际归还时间，无法确认还车。')
    }
  } else if (
    order.status !== 'IN_USE' &&
    order.status !== 'RETURN_REQUESTED'
  ) {
    throw new OrderError('当前订单没有待确认的还车申请。')
  }

  return completeReturn(
    state,
    order,
    now,
    false,
    input?.commissionRate ?? 0,
    input
      ? {
          actorId: input.actorId,
          photos: input.photos,
          note: input.note,
        }
      : undefined,
  )
}

export function requestEarlyReturn(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
  photos: string[] = [],
  note?: string,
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
  const isNewFlow = order.schemaVersion === 2
  const isEarly = isNewFlow && order.endAt
    ? now.getTime() < Date.parse(order.endAt)
    : todayString(now) < order.endDate

  const nextOrder = addEvent(
    {
      ...order,
      status: 'RETURN_REQUESTED',
      ...(isNewFlow ? { actualEndAt: timestamp } : {}),
      earlyReturnRequest: {
        id: createId('early-return'),
        requestedAt: timestamp,
        expectedReturnAt: timestamp,
        settlementNote: isNewFlow
          ? '还车时间已记录，超时费用以车主确认时的结算结果为准。'
          : '押金退还，未使用租金不退，无违约金（演示规则）。',
        status: 'PENDING',
        photos,
        note: note?.trim() || undefined,
        isEarly,
      },
    },
    isNewFlow && !isEarly ? 'RETURN_REQUESTED' : 'EARLY_RETURN_REQUESTED',
    'USER',
    timestamp,
    '租客提交还车申请',
  )

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
  }
}

export function approveEarlyReturn(
  state: PersistedStateV1,
  orderId: string,
  input?: ReturnConfirmInput,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new OrderError('订单不存在。')
  if (input?.actorId && order.ownerId !== input.actorId) {
    throw new OrderError('只有该车辆的车主可以确认还车。')
  }
  if (order.schemaVersion === 2) {
    if (order.status !== 'RETURN_REQUESTED') {
      throw new OrderError('订单不在可还车状态。')
    }
    if (!order.actualEndAt) {
      throw new OrderError('订单缺少实际归还时间，无法确认还车。')
    }
  } else if (
    order.status !== 'IN_USE' &&
    order.status !== 'RETURN_REQUESTED'
  ) {
    throw new OrderError('订单不在可还车状态。')
  }
  if (order.earlyReturnRequest?.status !== 'PENDING') {
    throw new OrderError('没有待审核的提前还车申请。')
  }

  return completeReturn(
    state,
    order,
    now,
    true,
    input?.commissionRate ?? 0,
    input
      ? {
          actorId: input.actorId,
          photos: input.photos,
          note: input.note,
        }
      : undefined,
  )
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

export function submitOrderReview(
  state: PersistedStateV1,
  orderId: string,
  userId: string,
  rating: number,
  content: string,
  now: Date = new Date(),
): { state: PersistedStateV1; order: Order } {
  const order = getOrderOrThrow(state, orderId, userId)
  if (order.status !== 'COMPLETED') {
    throw new OrderError('只有已完成的订单可以评价。')
  }
  if (order.review) throw new OrderError('该订单已经评价过了。')
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new OrderError('评分需为 1–5 星。')
  }

  const timestamp = nowIso(now)
  const nextOrder: Order = {
    ...order,
    review: {
      rating,
      content: content.trim(),
      createdAt: timestamp,
    },
    updatedAt: timestamp,
  }

  return {
    state: touch(state, replaceOrder(state.orders, nextOrder)),
    order: nextOrder,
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
