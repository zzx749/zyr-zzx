import {
  INSURANCE_DAY_MINUTES,
  RENTAL_PLAN_MINUTES,
  SHANGHAI_UTC_OFFSET_MINUTES,
  TIME_SLOT_MINUTES,
} from './rentalConfig'
import type { ISODateTime, RentalPlan } from './types'

export type RentalWindowReason =
  | 'INVALID_FORMAT'
  | 'NOT_SLOT_ALIGNED'
  | 'END_NOT_AFTER_START'

export interface RentalWindowValidation {
  valid: boolean
  minutes: number
  reason?: RentalWindowReason
  message?: string
}

export function parseIsoDateTime(value: string | null | undefined): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function isValidIsoDateTime(value: string | null | undefined): boolean {
  return parseIsoDateTime(value) !== null
}

/** 30 分钟粒度要求：秒和毫秒为 0，且时间点落在整 30 分钟。 */
export function isSlotAligned(value: string | null | undefined): boolean {
  const date = parseIsoDateTime(value)
  if (!date) return false
  if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0) {
    return false
  }
  return date.getTime() % (TIME_SLOT_MINUTES * 60_000) === 0
}

export function getDurationMinutes(
  startAt: ISODateTime,
  endAt: ISODateTime,
): number {
  const start = parseIsoDateTime(startAt)
  const end = parseIsoDateTime(endAt)
  if (!start || !end) {
    throw new Error('Invalid ISO date time')
  }
  return Math.round((end.getTime() - start.getTime()) / 60_000)
}

export function validateRentalWindow(
  startAt: ISODateTime,
  endAt: ISODateTime,
): RentalWindowValidation {
  const start = parseIsoDateTime(startAt)
  const end = parseIsoDateTime(endAt)
  if (!start || !end) {
    return {
      valid: false,
      minutes: 0,
      reason: 'INVALID_FORMAT',
      message: '开始或结束时间格式不正确。',
    }
  }

  if (!isSlotAligned(startAt) || !isSlotAligned(endAt)) {
    return {
      valid: false,
      minutes: 0,
      reason: 'NOT_SLOT_ALIGNED',
      message: `时间需按 ${TIME_SLOT_MINUTES} 分钟粒度选择。`,
    }
  }

  const minutes = getDurationMinutes(startAt, endAt)
  if (minutes <= 0) {
    return {
      valid: false,
      minutes,
      reason: 'END_NOT_AFTER_START',
      message: '结束时间必须晚于开始时间。',
    }
  }

  return { valid: true, minutes }
}

/** 半开区间重叠：[aStart, aEnd) 与 [bStart, bEnd)。 */
export function isHalfOpenOverlap(
  aStart: ISODateTime,
  aEnd: ISODateTime,
  bStart: ISODateTime,
  bEnd: ISODateTime,
): boolean {
  const aS = parseIsoDateTime(aStart)
  const aE = parseIsoDateTime(aEnd)
  const bS = parseIsoDateTime(bStart)
  const bE = parseIsoDateTime(bEnd)
  if (!aS || !aE || !bS || !bE) return false
  return aS.getTime() < bE.getTime() && bS.getTime() < aE.getTime()
}

/** 首尾相接不视为重叠。 */
export function areIntervalsAdjacent(
  aStart: ISODateTime,
  aEnd: ISODateTime,
  bStart: ISODateTime,
  bEnd: ISODateTime,
): boolean {
  const aS = parseIsoDateTime(aStart)
  const aE = parseIsoDateTime(aEnd)
  const bS = parseIsoDateTime(bStart)
  const bE = parseIsoDateTime(bEnd)
  if (!aS || !aE || !bS || !bE) return false
  return aE.getTime() === bS.getTime() || bE.getTime() === aS.getTime()
}

/** 每满或不足 24 小时均按 1 天；0 或负数返回 0。 */
export function getInsuranceDays(durationMinutes: number): number {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return 0
  return Math.ceil(durationMinutes / INSURANCE_DAY_MINUTES)
}

export function getPlanDurationMinutes(plan: RentalPlan): number {
  return RENTAL_PLAN_MINUTES[plan]
}

/** 支付截止边界：now >= deadline 即视为已到达/超过。 */
export function isPaymentDeadlineReached(
  deadline: ISODateTime,
  now: Date = new Date(),
): boolean {
  const parsed = parseIsoDateTime(deadline)
  return parsed ? now.getTime() >= parsed.getTime() : false
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0')
}

function shiftToShanghai(date: Date): Date {
  return new Date(date.getTime() + SHANGHAI_UTC_OFFSET_MINUTES * 60_000)
}

/** 将 ISO 时间按 Asia/Shanghai 展示为 yyyy-MM-dd HH:mm。 */
export function formatShanghaiDateTime(value: ISODateTime): string | null {
  const date = parseIsoDateTime(value)
  if (!date) return null
  const local = shiftToShanghai(date)
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(
    local.getUTCDate(),
  )} ${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`
}

/** 返回 ISO 时间在 Asia/Shanghai 的日期字符串 yyyy-MM-dd。 */
export function getShanghaiDateString(value: ISODateTime): string | null {
  return formatShanghaiDateTime(value)?.slice(0, 10) ?? null
}

/**
 * 将 Asia/Shanghai 的本地时间输入（yyyy-MM-ddTHH:mm）转换为 UTC ISO。
 * 输入非法时返回 null。
 */
export function parseShanghaiDateTime(value: string): ISODateTime | null {
  const match = value
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = Number(match[6] ?? 0)

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return null
  }

  const wallClock = Date.UTC(year, month - 1, day, hour, minute, second)
  const check = new Date(wallClock)
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute ||
    check.getUTCSeconds() !== second
  ) {
    return null
  }

  return new Date(
    wallClock - SHANGHAI_UTC_OFFSET_MINUTES * 60_000,
  ).toISOString()
}
