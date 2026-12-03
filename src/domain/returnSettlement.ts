import { OVERTIME_GRACE_MINUTES } from './rentalConfig'
import { parseIsoDateTime } from './rentalTime'
import type { ISODateTime, MoneyCents, ReturnSettlement } from './types'

/**
 * 超时分钟数：
 * - 未超过约定结束时间 → 0；
 * - 超过后按实际超时分钟向上取整（不扣除 30 分钟宽限）。
 */
export function getOvertimeMinutes(
  agreedEndAt: ISODateTime,
  actualEndAt: ISODateTime,
): number {
  const agreed = parseIsoDateTime(agreedEndAt)
  const actual = parseIsoDateTime(actualEndAt)
  if (!agreed || !actual) {
    throw new Error('Invalid return time')
  }
  const diffMs = actual.getTime() - agreed.getTime()
  if (diffMs <= 0) return 0
  return Math.ceil(diffMs / 60_000)
}

/**
 * 计费小时：30 分钟（含）以内免费；超过后按完整超时分钟向上取整。
 * 注意：不是 ceil((minutes - 30) / 60)。
 */
export function getBillableOvertimeHours(overtimeMinutes: number): number {
  if (!Number.isFinite(overtimeMinutes) || overtimeMinutes <= OVERTIME_GRACE_MINUTES) {
    return 0
  }
  return Math.ceil(overtimeMinutes / 60)
}

export function isValidHourlyRate(value: number | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Math.round(value) > 0
  )
}

export interface CalculateReturnSettlementInput {
  agreedEndAt: ISODateTime
  actualEndAt: ISODateTime
  hourlyCents?: MoneyCents
  now?: Date
}

/**
 * 生成独立还车结算。
 * 缺失/非法小时价时返回 NEGOTIATION_REQUIRED，不伪造 0 元结算。
 */
export function calculateReturnSettlement(
  input: CalculateReturnSettlementInput,
): ReturnSettlement {
  const overtimeMinutes = getOvertimeMinutes(
    input.agreedEndAt,
    input.actualEndAt,
  )
  const billedOvertimeHours = getBillableOvertimeHours(overtimeMinutes)
  const hourlyRateCents = isValidHourlyRate(input.hourlyCents)
    ? Math.round(input.hourlyCents)
    : undefined
  const calculatedAt = (input.now ?? new Date()).toISOString()

  if (billedOvertimeHours === 0) {
    return {
      agreedEndAt: input.agreedEndAt,
      actualEndAt: input.actualEndAt,
      graceMinutes: OVERTIME_GRACE_MINUTES,
      overtimeMinutes,
      billedOvertimeHours,
      hourlyRateCents,
      overtimeFeeCents: 0,
      status: 'CALCULATED',
      calculatedAt,
    }
  }

  if (!hourlyRateCents) {
    return {
      agreedEndAt: input.agreedEndAt,
      actualEndAt: input.actualEndAt,
      graceMinutes: OVERTIME_GRACE_MINUTES,
      overtimeMinutes,
      billedOvertimeHours,
      status: 'NEGOTIATION_REQUIRED',
      note: '车辆未配置有效小时租金，超时费用需双方协商确认。',
      calculatedAt,
    }
  }

  return {
    agreedEndAt: input.agreedEndAt,
    actualEndAt: input.actualEndAt,
    graceMinutes: OVERTIME_GRACE_MINUTES,
    overtimeMinutes,
    billedOvertimeHours,
    hourlyRateCents,
    overtimeFeeCents: billedOvertimeHours * hourlyRateCents,
    status: 'CALCULATED',
    calculatedAt,
  }
}
