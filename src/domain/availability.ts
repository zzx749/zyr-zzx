import {
  addDaysToDateString,
  isExpired,
  isPastDate,
  validateRentalRange,
} from './dates'
import type {
  AvailabilityResult,
  DateAvailability,
  DateString,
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
    storeId: order.pickupStoreId,
    startDate: order.startDate,
    endDate: order.endDate,
    source: 'ORDER',
  }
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

export interface AvailabilityInput {
  modelId: string
  storeId: string
  startDate: DateString
  endDate: DateString
  units: VehicleUnit[]
  stores: Store[]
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
      unit.storeId === storeId &&
      unit.status === 'AVAILABLE',
  )

  return candidates.filter((unit) =>
    isUnitFree(unit.id, startDate, endDate, reservations),
  )
}

export function checkAvailability(input: AvailabilityInput): AvailabilityResult {
  const {
    startDate,
    endDate,
    storeId,
    stores,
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

  const store = stores.find((item) => item.id === storeId)
  if (!store || store.status !== 'OPEN' || !store.pickupEnabled) {
    return {
      available: false,
      freeUnitCount: 0,
      reason: 'STORE_UNAVAILABLE',
    }
  }

  const storeUnits = units.filter(
    (unit) =>
      unit.modelId === modelId &&
      unit.storeId === storeId &&
      unit.status === 'AVAILABLE',
  )

  if (storeUnits.length === 0) {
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
  const { date, storeId, stores, units, modelId, now = new Date() } = input

  if (isPastDate(date, now)) {
    return { date, status: 'UNAVAILABLE' }
  }

  const store = stores.find((item) => item.id === storeId)
  if (!store || store.status !== 'OPEN' || !store.pickupEnabled) {
    return { date, status: 'UNAVAILABLE' }
  }

  const storeUnits = units.filter(
    (unit) =>
      unit.modelId === modelId &&
      unit.storeId === storeId &&
      unit.status === 'AVAILABLE',
  )

  if (storeUnits.length === 0) {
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
