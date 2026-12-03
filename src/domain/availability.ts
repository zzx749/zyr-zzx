import {
  addDaysToDateString,
  isExpired,
  isPastDate,
  validateRentalRange,
} from './dates'
import { MIN_HOURLY_RENTAL_MINUTES } from './rentalConfig'
import {
  getShanghaiDateString,
  isHalfOpenOverlap,
  isPaymentDeadlineReached,
  parseIsoDateTime,
  validateRentalWindow,
} from './rentalTime'
import type {
  AvailabilityResult,
  BikeModel,
  DateAvailability,
  DateString,
  ISODateTime,
  Order,
  OrderStatus,
  Reservation,
  SeedReservation,
  Store,
  VehicleUnit,
} from './types'

export const BLOCKING_ORDER_STATUSES: OrderStatus[] = [
  'PENDING_PAYMENT',
  'PENDING_CONFIRMATION',
  'AWAITING_PICKUP',
  'IN_USE',
  'RETURN_REQUESTED',
]

export function isBlockingOrder(order: Order, now: Date = new Date()): boolean {
  if (!BLOCKING_ORDER_STATUSES.includes(order.status)) return false
  if (order.status === 'PENDING_PAYMENT' && isExpired(order.expiresAt, now)) {
    return false
  }
  return true
}

export function rangesOverlap(
  aStart: DateString,
  aEnd: DateString,
  bStart: DateString,
  bEnd: DateString,
): boolean {
  return aStart < bEnd && bStart < aEnd
}

export function orderToReservation(order: Order): Reservation {
  return {
    id: `reservation-${order.id}`,
    orderId: order.id,
    unitId: order.unitId,
    modelId: order.bikeModelId,
    storeId: order.pickupStoreId ?? '',
    startDate: order.startDate,
    endDate: order.endDate,
    source: 'ORDER',
  }
}

/** 车主设置的日期窗口，未设置则表示不限。 */
export function isRangeWithinListing(
  bike: BikeModel,
  startDate: DateString,
  endDate: DateString,
): boolean {
  if (bike.availableFrom && startDate < bike.availableFrom) return false
  if (bike.availableTo && endDate > bike.availableTo) return false
  return true
}

export function isDateWithinListing(bike: BikeModel, date: DateString): boolean {
  if (bike.availableFrom && date < bike.availableFrom) return false
  if (bike.availableTo && date > bike.availableTo) return false
  return true
}

export function getBlockingReservations(
  orders: Order[],
  seedReservations: SeedReservation[],
  now: Date = new Date(),
): Reservation[] {
  const orderReservations = orders
    .filter((order) => isBlockingOrder(order, now))
    .map(orderToReservation)

  const seededReservations: Reservation[] = seedReservations.map((reservation) => ({
    ...reservation,
    source: 'SEED',
  }))

  return [...orderReservations, ...seededReservations]
}

export function isUnitFree(
  unitId: string,
  startDate: DateString,
  endDate: DateString,
  reservations: Reservation[],
): boolean {
  return !reservations.some(
    (reservation) =>
      reservation.unitId === unitId &&
      rangesOverlap(
        startDate,
        endDate,
        reservation.startDate,
        reservation.endDate,
      ),
  )
}

/** C2C 个人车源同一时间只能被一个订单占用。 */
export function isModelFree(
  modelId: string,
  startDate: DateString,
  endDate: DateString,
  reservations: Reservation[],
): boolean {
  return !reservations.some(
    (reservation) =>
      reservation.modelId === modelId &&
      rangesOverlap(
        startDate,
        endDate,
        reservation.startDate,
        reservation.endDate,
      ),
  )
}

export interface AvailabilityInput {
  modelId: string
  /** 留空时按个人车主车源统计全部可用车辆，不再受平台门店限制。 */
  storeId?: string
  startDate: DateString
  endDate: DateString
  units: VehicleUnit[]
  stores?: Store[]
  orders: Order[]
  seedReservations: SeedReservation[]
  now?: Date
}

export function getFreeUnits(input: AvailabilityInput): VehicleUnit[] {
  const {
    modelId,
    storeId,
    startDate,
    endDate,
    units,
    orders,
    seedReservations,
    now = new Date(),
  } = input

  const reservations = getBlockingReservations(orders, seedReservations, now)
  const candidates = units.filter(
    (unit) =>
      unit.modelId === modelId &&
      unit.status === 'AVAILABLE' &&
      (!storeId || unit.storeId === storeId),
  )

  if (!storeId) {
    // 个人车源是一台具体车辆，按车源整体判断是否被占用。
    return isModelFree(modelId, startDate, endDate, reservations)
      ? candidates.slice(0, 1)
      : []
  }

  return candidates.filter((unit) =>
    isUnitFree(unit.id, startDate, endDate, reservations),
  )
}

export function checkAvailability(input: AvailabilityInput): AvailabilityResult {
  const {
    startDate,
    endDate,
    storeId,
    stores = [],
    units,
    modelId,
    now = new Date(),
  } = input

  const range = validateRentalRange(startDate, endDate, now)
  if (!range.valid) {
    return {
      available: false,
      freeUnitCount: 0,
      reason: 'DATE_INVALID',
    }
  }

  if (storeId) {
    const store = stores.find((item) => item.id === storeId)
    if (!store || store.status !== 'OPEN' || !store.pickupEnabled) {
      return {
        available: false,
        freeUnitCount: 0,
        reason: 'STORE_UNAVAILABLE',
      }
    }
  }

  const candidates = units.filter(
    (unit) =>
      unit.modelId === modelId &&
      unit.status === 'AVAILABLE' &&
      (!storeId || unit.storeId === storeId),
  )

  if (candidates.length === 0) {
    return {
      available: false,
      freeUnitCount: 0,
      reason: 'NO_UNIT',
    }
  }

  const freeUnits = getFreeUnits(input)
  return {
    available: freeUnits.length > 0,
    freeUnitCount: freeUnits.length,
    reason: freeUnits.length > 0 ? undefined : 'ALL_BOOKED',
  }
}

export interface DayAvailabilityInput
  extends Omit<AvailabilityInput, 'startDate' | 'endDate'> {
  date: DateString
}

export function getDayAvailability(input: DayAvailabilityInput): DateAvailability {
  const { date, storeId, stores = [], units, modelId, now = new Date() } = input

  if (isPastDate(date, now)) {
    return { date, status: 'UNAVAILABLE' }
  }

  if (storeId) {
    const store = stores.find((item) => item.id === storeId)
    if (!store || store.status !== 'OPEN' || !store.pickupEnabled) {
      return { date, status: 'UNAVAILABLE' }
    }
  }

  const candidates = units.filter(
    (unit) =>
      unit.modelId === modelId &&
      unit.status === 'AVAILABLE' &&
      (!storeId || unit.storeId === storeId),
  )

  if (candidates.length === 0) {
    return { date, status: 'UNAVAILABLE' }
  }

  const result = checkAvailability({
    ...input,
    startDate: date,
    endDate: addDaysToDateString(date, 1),
  })

  if (result.available) {
    return { date, status: 'AVAILABLE' }
  }

  if (result.reason === 'ALL_BOOKED') {
    return { date, status: 'FULL' }
  }

  return { date, status: 'UNAVAILABLE' }
}

/* -------------------------------------------------------------------------- */
/* 精确时间可用性（新交易系统）                                                */
/* -------------------------------------------------------------------------- */

export type AvailabilityConflictReason =
  | 'PRECISE_TIME_OVERLAP'
  | 'LEGACY_DATE_OVERLAP'

export interface OrderTimeConflict {
  order: Order
  reason: AvailabilityConflictReason
}

export interface VehicleAvailabilityInput {
  modelId: string
  startAt: ISODateTime
  endAt: ISODateTime
  orders: Order[]
  /** 重新报价或续租时可排除当前订单自身。 */
  excludeOrderId?: string
  now?: Date
}

export type VehicleAvailabilityReason =
  | 'INVALID_WINDOW'
  | 'TIME_CONFLICT'
  | 'UNRESOLVED_ORDER_TIME'

export interface VehicleAvailabilityResult {
  available: boolean
  reason?: VehicleAvailabilityReason
  durationMinutes: number
  conflicts: OrderTimeConflict[]
  /** 占用了车辆但既没有精确时间、也没有可用的旧日期范围。 */
  unresolvedOrderIds: string[]
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/

export function isValidRentalWindow(
  startAt: ISODateTime,
  endAt: ISODateTime,
): boolean {
  const validation = validateRentalWindow(startAt, endAt)
  return validation.valid && validation.minutes >= MIN_HOURLY_RENTAL_MINUTES
}

export function hasTimeOverlap(
  aStart: ISODateTime,
  aEnd: ISODateTime,
  bStart: ISODateTime,
  bEnd: ISODateTime,
): boolean {
  return isHalfOpenOverlap(aStart, aEnd, bStart, bEnd)
}

/**
 * 新订单占用规则：
 * - 未接受申请不占用；
 * - 车主接受后（有 acceptedAt）开始占用；
 * - 支付成功后继续占用；
 * - 租赁中、待还车占用；
 * - 完成、取消、退款、支付超时不占用。
 *
 * 旧订单继续使用旧状态机规则。
 */
export function isOrderBlockingAvailability(
  order: Order,
  now: Date = new Date(),
): boolean {
  if (order.status === 'COMPLETED' || order.status === 'CANCELLED') {
    return false
  }
  if (order.payment.status === 'REFUNDED') return false

  if (order.schemaVersion === 2) {
    if (order.status === 'PENDING_PAYMENT') {
      if (order.payment.status === 'PAID') return true
      if (!order.acceptedAt) return false
      if (
        order.paymentDeadline &&
        isPaymentDeadlineReached(order.paymentDeadline, now)
      ) {
        return false
      }
      return true
    }
    return (
      order.status === 'AWAITING_PICKUP' ||
      order.status === 'IN_USE' ||
      order.status === 'RETURN_REQUESTED'
    )
  }

  // 历史订单保留旧状态语义：旧 PENDING_PAYMENT 仍按旧规则占用。
  return isBlockingOrder(order, now)
}

function hasPreciseOrderTime(order: Order): boolean {
  const start = parseIsoDateTime(order.startAt)
  const end = parseIsoDateTime(order.endAt)
  return Boolean(start && end && end.getTime() > start.getTime())
}

function hasLegacyDateRange(order: Order): boolean {
  return (
    DATE_ONLY_RE.test(order.startDate) &&
    DATE_ONLY_RE.test(order.endDate) &&
    order.startDate < order.endDate
  )
}

/**
 * 历史订单只有日期时，按原业务语义以整日范围判断冲突。
 * 该函数不写入、也不伪造 startAt/endAt。
 */
export function doesLegacyDateRangeOverlap(
  order: Order,
  startAt: ISODateTime,
  endAt: ISODateTime,
): boolean {
  if (!hasLegacyDateRange(order)) return false
  const requestedStartDate = getShanghaiDateString(startAt)
  const endTime = Date.parse(endAt)
  if (!requestedStartDate || Number.isNaN(endTime)) return false
  // 半开区间：结束瞬间所在的最后一毫秒对应最后一个被占用日期。
  const requestedEndDate = getShanghaiDateString(
    new Date(endTime - 1).toISOString(),
  )
  if (!requestedEndDate) return false

  return (
    requestedStartDate < order.endDate &&
    order.startDate <= requestedEndDate
  )
}

function collectVehicleConflicts(input: VehicleAvailabilityInput): {
  conflicts: OrderTimeConflict[]
  unresolvedOrderIds: string[]
} {
  const now = input.now ?? new Date()
  const conflicts: OrderTimeConflict[] = []
  const unresolvedOrderIds: string[] = []

  for (const order of input.orders) {
    if (order.bikeModelId !== input.modelId) continue
    if (input.excludeOrderId && order.id === input.excludeOrderId) continue
    if (!isOrderBlockingAvailability(order, now)) continue

    if (hasPreciseOrderTime(order) && order.startAt && order.endAt) {
      if (
        hasTimeOverlap(
          order.startAt,
          order.endAt,
          input.startAt,
          input.endAt,
        )
      ) {
        conflicts.push({ order, reason: 'PRECISE_TIME_OVERLAP' })
      }
      continue
    }

    if (hasLegacyDateRange(order)) {
      if (doesLegacyDateRangeOverlap(order, input.startAt, input.endAt)) {
        conflicts.push({ order, reason: 'LEGACY_DATE_OVERLAP' })
      }
      continue
    }

    // 无法判断时间的历史/异常订单：不静默放行，交由调用方处理。
    unresolvedOrderIds.push(order.id)
  }

  conflicts.sort((a, b) => a.order.id.localeCompare(b.order.id))
  unresolvedOrderIds.sort((a, b) => a.localeCompare(b))
  return { conflicts, unresolvedOrderIds }
}

export function getVehicleAvailability(
  input: VehicleAvailabilityInput,
): VehicleAvailabilityResult {
  const validation = validateRentalWindow(input.startAt, input.endAt)
  if (!validation.valid || validation.minutes < MIN_HOURLY_RENTAL_MINUTES) {
    return {
      available: false,
      reason: 'INVALID_WINDOW',
      durationMinutes: validation.valid ? validation.minutes : 0,
      conflicts: [],
      unresolvedOrderIds: [],
    }
  }

  const { conflicts, unresolvedOrderIds } = collectVehicleConflicts(input)
  if (conflicts.length > 0) {
    return {
      available: false,
      reason: 'TIME_CONFLICT',
      durationMinutes: validation.minutes,
      conflicts,
      unresolvedOrderIds,
    }
  }
  if (unresolvedOrderIds.length > 0) {
    return {
      available: false,
      reason: 'UNRESOLVED_ORDER_TIME',
      durationMinutes: validation.minutes,
      conflicts,
      unresolvedOrderIds,
    }
  }

  return {
    available: true,
    durationMinutes: validation.minutes,
    conflicts: [],
    unresolvedOrderIds: [],
  }
}

export function findConflictingOrders(
  input: VehicleAvailabilityInput,
): OrderTimeConflict[] {
  const validation = validateRentalWindow(input.startAt, input.endAt)
  if (!validation.valid || validation.minutes < MIN_HOURLY_RENTAL_MINUTES) {
    return []
  }
  return collectVehicleConflicts(input).conflicts
}
