import {
  addDaysToDateString,
  getPaymentExpiresAt,
  getRentalDays,
  todayString,
} from '@/domain/dates'
import type {
  Order,
  OrderEvent,
  PersistedStateV1,
  SeedReservation,
  UserCoupon,
} from '@/domain/types'
import { createOrderNo } from '@/lib/id'
import { bikes } from './bikes'
import { legacySeedQuotes } from './legacySeedQuotes'
import {
  campuses,
  createAnnouncements,
  createAuditLogs,
  createComplaints,
  createMessages,
  createRefunds,
  createSettlements,
  createWithdrawals,
  pendingUser,
  pendingVehicle,
  platformRules,
  staffUsers,
} from './platformSeed'
import { coupons } from './coupons'
import { stores } from './stores'
import { units } from './units'

export const DEMO_USER_ID = 'user-demo'
export const DEMO_PHONE = '13800138000'
export const DEMO_PASSWORD = 'demo1234'
export const DEMO_PASSWORD_SALT = 'greenride-demo-salt'
/** SHA-256(demo1234 + greenride-demo-salt)，仅用于本地演示。 */
export const DEMO_PASSWORD_HASH =
  '5e1d9083b38b2de820ee23dd6c8d00d6b03614f0fc693a872057bb1942c90079'

function createSeedReservations(now: Date): SeedReservation[] {
  const today = todayString(now)
  const ranges = [
    {
      id: 'seed-res-c1-jingan-1',
      unitId: 'unit-c1-jingan-1',
      modelId: 'bike-c1',
      storeId: 'store-jingan',
      start: addDaysToDateString(today, 2),
      end: addDaysToDateString(today, 5),
      reason: '外部用户预约',
    },
    {
      id: 'seed-res-c1-jingan-2',
      unitId: 'unit-c1-jingan-2',
      modelId: 'bike-c1',
      storeId: 'store-jingan',
      start: addDaysToDateString(today, 20),
      end: addDaysToDateString(today, 25),
      reason: '外部用户预约',
    },
    {
      id: 'seed-res-c1-jingan-3',
      unitId: 'unit-c1-jingan-1',
      modelId: 'bike-c1',
      storeId: 'store-jingan',
      start: addDaysToDateString(today, 20),
      end: addDaysToDateString(today, 25),
      reason: '外部用户预约',
    },
    {
      id: 'seed-res-x1-lujiazui-1',
      unitId: 'unit-x1-lujiazui-1',
      modelId: 'bike-x1',
      storeId: 'store-lujiazui',
      start: addDaysToDateString(today, 1),
      end: addDaysToDateString(today, 4),
      reason: '外部用户预约',
    },
    {
      id: 'seed-res-s2-xujiahui-1',
      unitId: 'unit-s2-xujiahui-1',
      modelId: 'bike-s2',
      storeId: 'store-xujiahui',
      start: addDaysToDateString(today, 6),
      end: addDaysToDateString(today, 8),
      reason: '外部用户预约',
    },
    {
      id: 'seed-res-v1-zhongshan-1',
      unitId: 'unit-v1-zhongshan-1',
      modelId: 'bike-v1',
      storeId: 'store-zhongshan',
      start: addDaysToDateString(today, 3),
      end: addDaysToDateString(today, 6),
      reason: '外部用户预约',
    },
    {
      id: 'seed-res-c2-jingan-1',
      unitId: 'unit-c2-jingan-1',
      modelId: 'bike-c2',
      storeId: 'store-jingan',
      start: addDaysToDateString(today, 10),
      end: addDaysToDateString(today, 12),
      reason: '外部用户预约',
    },
  ]

  return ranges.map(({ start, end, ...rest }) => ({
    ...rest,
    startDate: start,
    endDate: end,
  }))
}

function createDemoUserCoupons(now: Date): UserCoupon[] {
  const claimedAt = now.toISOString()

  return [
    {
      id: 'uc-demo-new-30',
      userId: DEMO_USER_ID,
      couponId: 'coupon-new-30',
      status: 'AVAILABLE',
      claimedAt,
    },
    {
      id: 'uc-demo-week-10',
      userId: DEMO_USER_ID,
      couponId: 'coupon-week-10',
      status: 'AVAILABLE',
      claimedAt,
    },
    {
      id: 'uc-demo-range-80',
      userId: DEMO_USER_ID,
      couponId: 'coupon-range-80',
      status: 'AVAILABLE',
      claimedAt,
    },
    {
      id: 'uc-demo-expired',
      userId: DEMO_USER_ID,
      couponId: 'coupon-expired-20',
      status: 'EXPIRED',
      claimedAt,
    },
  ]
}

function hoursAgo(now: Date, hours: number): string {
  return new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString()
}

function seedOrder(params: {
  index: number
  bikeId: string
  unitId: string
  pickupStoreId: string
  returnStoreId: string
  startOffset: number
  endOffset: number
  status: Order['status']
  createdAtHoursAgo: number
  paid: boolean
  depositRefunded?: boolean
  cancellationReason?: string
  now: Date
}): Order {
  const {
    index,
    bikeId,
    unitId,
    pickupStoreId,
    returnStoreId,
    startOffset,
    endOffset,
    status,
    createdAtHoursAgo,
    paid,
    depositRefunded = false,
    cancellationReason,
    now,
  } = params

  const bike = bikes.find((item) => item.id === bikeId)
  if (!bike) throw new Error(`Missing seed bike ${bikeId}`)

  const today = todayString(now)
  const startDate = addDaysToDateString(today, startOffset)
  const endDate = addDaysToDateString(today, endOffset)
  const rentalDays = getRentalDays(startDate, endDate)
  const fixedQuote = legacySeedQuotes[index]
  if (!fixedQuote) {
    throw new Error(`Missing legacy seed quote for order ${index}`)
  }
  const quote = {
    ...fixedQuote,
    planLines: fixedQuote.planLines.map((line) => ({ ...line })),
  }
  const createdAt = hoursAgo(now, createdAtHoursAgo)
  const paidAt = createdAt
  const orderNo = createOrderNo(new Date(createdAt), index)

  const events: OrderEvent[] = [
    {
      id: `seed-event-created-${index}`,
      type: 'CREATED',
      actor: 'USER',
      at: createdAt,
    },
  ]

  if (paid) {
    events.push({
      id: `seed-event-paid-${index}`,
      type: 'PAID',
      actor: 'USER',
      at: paidAt,
    })
  }

  if (
    status === 'AWAITING_PICKUP' ||
    status === 'IN_USE' ||
    status === 'COMPLETED'
  ) {
    events.push({
      id: `seed-event-confirmed-${index}`,
      type: 'CONFIRMED',
      actor: 'STORE',
      at: paidAt,
    })
  }

  if (status === 'IN_USE' || status === 'COMPLETED') {
    events.push({
      id: `seed-event-picked-${index}`,
      type: 'PICKED_UP',
      actor: 'STORE',
      at: hoursAgo(now, Math.max(1, createdAtHoursAgo - 1)),
    })
  }

  if (status === 'COMPLETED') {
    events.push({
      id: `seed-event-returned-${index}`,
      type: 'RETURNED',
      actor: 'STORE',
      at: hoursAgo(now, 1),
    })
  }

  if (status === 'CANCELLED') {
    events.push({
      id: `seed-event-cancelled-${index}`,
      type: 'CANCELLED',
      actor: 'USER',
      at: hoursAgo(now, Math.max(1, createdAtHoursAgo - 2)),
      note: cancellationReason,
    })
  }

  const lastEvent = events[events.length - 1]
  const seedRate = bike.campusId === 'campus-east' ? 0.12 : 0.1
  const completedCommission =
    status === 'COMPLETED'
      ? Math.round(quote.amountDueCents * seedRate)
      : undefined

  return {
    id: `seed-order-${index}`,
    orderNo,
    userId: DEMO_USER_ID,
    ownerId: bike.ownerId,
    campusId: bike.campusId,
    bikeModelId: bikeId,
    unitId,
    startDate,
    endDate,
    rentalDays,
    pickupStoreId,
    returnStoreId,
    status,
    renter: {
      name: '演示用户',
      phone: DEMO_PHONE,
    },
    quote,
    payment: {
      method: 'MOCK',
      status:
        status === 'PENDING_PAYMENT'
          ? 'UNPAID'
          : status === 'CANCELLED' && paid
            ? 'REFUNDED'
            : 'PAID',
      amountPaidCents: paid ? quote.totalChargeCents : 0,
      refundedCents:
        status === 'CANCELLED' && paid ? quote.totalChargeCents : 0,
      paidAt: paid ? paidAt : undefined,
    },
    depositStatus:
      status === 'PENDING_PAYMENT'
        ? 'PENDING'
        : depositRefunded || status === 'COMPLETED' || status === 'CANCELLED'
          ? 'REFUNDED'
          : 'PAID',
    expiresAt: status === 'PENDING_PAYMENT' ? getPaymentExpiresAt(now) : undefined,
    extensionRequests: [],
    events,
    cancellation:
      status === 'CANCELLED'
        ? {
            reason: cancellationReason ?? '用户取消',
            cancelledAt: lastEvent.at,
            refundedCents: paid ? quote.totalChargeCents : 0,
          }
        : undefined,
    returnInfo:
      status === 'COMPLETED'
        ? {
            returnedAt: lastEvent.at,
            storeId: returnStoreId,
            isEarly: false,
          }
        : undefined,
    handover:
      status === 'COMPLETED'
        ? {
            pickup: {
              photos: [],
              note: '演示数据：双方线下完成取车交接。',
              confirmedAt: events.find((event) => event.type === 'PICKED_UP')?.at ?? paidAt,
              confirmedBy: 'OWNER',
            },
            return: {
              photos: [],
              note: '演示数据：双方线下完成还车交接。',
              confirmedAt: lastEvent.at,
              confirmedBy: 'OWNER',
            },
          }
        : undefined,
    commissionCents: completedCommission,
    ownerReceivableCents:
      completedCommission !== undefined
        ? Math.max(0, quote.amountDueCents - completedCommission)
        : undefined,
    settlementId: status === 'COMPLETED' ? 'settlement-1' : undefined,
    schemaVersion: 1,
    legacyStatus: status,
    createdAt,
    updatedAt: lastEvent.at,
  }
}

function createSeedOrders(now: Date): Order[] {
  return [
    seedOrder({
      index: 6,
      bikeId: 'bike-c2',
      unitId: 'unit-c2-xujiahui-1',
      pickupStoreId: 'store-xujiahui',
      returnStoreId: 'store-xujiahui',
      startOffset: 7,
      endOffset: 10,
      status: 'PENDING_PAYMENT',
      createdAtHoursAgo: 0.5,
      paid: false,
      now,
    }),
    seedOrder({
      index: 5,
      bikeId: 'bike-s1',
      unitId: 'unit-s1-lujiazui-1',
      pickupStoreId: 'store-lujiazui',
      returnStoreId: 'store-lujiazui',
      startOffset: 8,
      endOffset: 11,
      status: 'PENDING_CONFIRMATION',
      createdAtHoursAgo: 2,
      paid: true,
      now,
    }),
    seedOrder({
      index: 4,
      bikeId: 'bike-x3',
      unitId: 'unit-x3-zhongshan-1',
      pickupStoreId: 'store-zhongshan',
      returnStoreId: 'store-zhongshan',
      startOffset: 0,
      endOffset: 3,
      status: 'AWAITING_PICKUP',
      createdAtHoursAgo: 5,
      paid: true,
      now,
    }),
    seedOrder({
      index: 3,
      bikeId: 'bike-x1',
      unitId: 'unit-x1-zhongshan-1',
      pickupStoreId: 'store-zhongshan',
      returnStoreId: 'store-zhongshan',
      startOffset: -2,
      endOffset: 3,
      status: 'IN_USE',
      createdAtHoursAgo: 50,
      paid: true,
      now,
    }),
    seedOrder({
      index: 2,
      bikeId: 'bike-v2',
      unitId: 'unit-v2-jingan-2',
      pickupStoreId: 'store-jingan',
      returnStoreId: 'store-jingan',
      startOffset: -15,
      endOffset: -10,
      status: 'COMPLETED',
      createdAtHoursAgo: 380,
      paid: true,
      now,
    }),
    seedOrder({
      index: 1,
      bikeId: 'bike-s2',
      unitId: 'unit-s2-zhongshan-1',
      pickupStoreId: 'store-zhongshan',
      returnStoreId: 'store-zhongshan',
      startOffset: -3,
      endOffset: -1,
      status: 'CANCELLED',
      createdAtHoursAgo: 96,
      paid: true,
      cancellationReason: '行程调整，用户取消',
      now,
    }),
  ]
}

export function createSeedState(now: Date = new Date()): PersistedStateV1 {
  return {
    version: 2,
    users: [
      {
        id: DEMO_USER_ID,
        name: '演示用户',
        phone: DEMO_PHONE,
        email: 'demo@greenride.local',
        passwordHash: DEMO_PASSWORD_HASH,
        passwordSalt: DEMO_PASSWORD_SALT,
        createdAt: '2026-01-01T09:00:00+08:00',
        roles: ['TENANT', 'OWNER'],
        activeIdentity: 'TENANT',
        campusId: 'campus-main',
        studentVerification: {
          status: 'APPROVED',
          studentNo: '20260001',
          campusId: 'campus-main',
          submittedAt: '2026-01-02T09:00:00+08:00',
          reviewedAt: '2026-01-03T09:00:00+08:00',
        },
        ownerVerification: {
          status: 'APPROVED',
          campusId: 'campus-main',
          submittedAt: '2026-01-02T09:00:00+08:00',
          reviewedAt: '2026-01-03T09:00:00+08:00',
        },
        status: 'ACTIVE',
        permissions: [],
      },
      {
        id: 'user-owner-2',
        name: '林同学',
        phone: '13800138002',
        email: 'owner2@greenride.local',
        passwordHash: DEMO_PASSWORD_HASH,
        passwordSalt: DEMO_PASSWORD_SALT,
        createdAt: '2026-02-10T09:00:00+08:00',
        roles: ['TENANT', 'OWNER'],
        activeIdentity: 'OWNER',
        campusId: 'campus-east',
        studentVerification: {
          status: 'APPROVED',
          studentNo: '20260088',
          campusId: 'campus-east',
          submittedAt: '2026-02-11T09:00:00+08:00',
          reviewedAt: '2026-02-12T09:00:00+08:00',
        },
        ownerVerification: {
          status: 'APPROVED',
          campusId: 'campus-east',
          submittedAt: '2026-02-11T09:00:00+08:00',
          reviewedAt: '2026-02-12T09:00:00+08:00',
        },
        status: 'ACTIVE',
        permissions: [],
      },
      ...staffUsers,
      pendingUser,
    ],
    sessionUserId: null,
    campuses,
    bikes: [...bikes, pendingVehicle],
    stores,
    units,
    orders: createSeedOrders(now),
    seedReservations: createSeedReservations(now),
    coupons,
    userCoupons: createDemoUserCoupons(now),
    favorites: [
      {
        userId: DEMO_USER_ID,
        bikeId: 'bike-c1',
        createdAt: now.toISOString(),
      },
      {
        userId: DEMO_USER_ID,
        bikeId: 'bike-x1',
        createdAt: now.toISOString(),
      },
    ],
    complaints: createComplaints(now),
    refunds: createRefunds(now),
    withdrawals: createWithdrawals(now),
    settlements: createSettlements(now),
    announcements: createAnnouncements(now),
    auditLogs: createAuditLogs(now),
    messages: createMessages(now),
    platformRules,
    updatedAt: now.toISOString(),
  }
}
