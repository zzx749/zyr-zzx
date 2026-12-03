import {
  addDays,
  addMinutes,
  differenceInCalendarDays,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
} from 'date-fns'
import type { DateString } from './types'
import { PAYMENT_WINDOW_MINUTES } from './rentalConfig'

export const MAX_RENTAL_DAYS = 90
export const MIN_RENTAL_DAYS = 1
export { PAYMENT_WINDOW_MINUTES }

export function toDateString(date: Date): DateString {
  return format(date, 'yyyy-MM-dd')
}

export function todayString(now: Date = new Date()): DateString {
  return toDateString(startOfDay(now))
}

export function parseDateString(value: DateString): Date {
  return parseISO(value)
}

export function addDaysToDateString(value: DateString, days: number): DateString {
  return toDateString(addDays(parseDateString(value), days))
}

export function getRentalDays(startDate: DateString, endDate: DateString): number {
  return differenceInCalendarDays(parseDateString(endDate), parseDateString(startDate))
}

export interface RentalRangeValidation {
  valid: boolean
  days: number
  reason?: 'INVALID_FORMAT' | 'START_IN_PAST' | 'END_NOT_AFTER_START' | 'TOO_LONG'
  message?: string
}

export function validateRentalRange(
  startDate: DateString,
  endDate: DateString,
  now: Date = new Date(),
): RentalRangeValidation {
  if (!startDate || !endDate) {
    return {
      valid: false,
      days: 0,
      reason: 'INVALID_FORMAT',
      message: '请选择开始日期和结束日期。',
    }
  }

  const start = parseDateString(startDate)
  const end = parseDateString(endDate)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      valid: false,
      days: 0,
      reason: 'INVALID_FORMAT',
      message: '日期格式不正确，请重新选择。',
    }
  }

  if (isBefore(startOfDay(start), startOfDay(now))) {
    return {
      valid: false,
      days: 0,
      reason: 'START_IN_PAST',
      message: '开始日期不能早于今天。',
    }
  }

  const days = getRentalDays(startDate, endDate)

  if (days < MIN_RENTAL_DAYS) {
    return {
      valid: false,
      days,
      reason: 'END_NOT_AFTER_START',
      message: '结束日期必须晚于开始日期，最少租 1 天。',
    }
  }

  if (days > MAX_RENTAL_DAYS) {
    return {
      valid: false,
      days,
      reason: 'TOO_LONG',
      message: `第一期最长租期为 ${MAX_RENTAL_DAYS} 天。`,
    }
  }

  return { valid: true, days }
}

export function isPastDate(value: DateString, now: Date = new Date()): boolean {
  return isBefore(parseDateString(value), startOfDay(now))
}

export function isSameDate(a: DateString, b: DateString): boolean {
  return isSameDay(parseDateString(a), parseDateString(b))
}

/** 返回 [startDate, endDate) 内的所有日期，用于库存逐日计算。 */
export function eachDateInRentalRange(
  startDate: DateString,
  endDate: DateString,
): DateString[] {
  const days = getRentalDays(startDate, endDate)
  if (days <= 0) return []

  return Array.from({ length: days }, (_, index) =>
    addDaysToDateString(startDate, index),
  )
}

export function formatDateLabel(value: DateString): string {
  return format(parseDateString(value), 'M月d日')
}

export function formatDateWithWeekday(value: DateString): string {
  return format(parseDateString(value), 'M月d日 EEEE')
}

export function formatDateRange(startDate: DateString, endDate: DateString): string {
  return `${formatDateLabel(startDate)} — ${formatDateLabel(endDate)}`
}

export function formatDateTime(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value
  return format(date, 'yyyy-MM-dd HH:mm')
}

export function getPaymentExpiresAt(now: Date = new Date()): string {
  return addMinutes(now, PAYMENT_WINDOW_MINUTES).toISOString()
}

export function isExpired(expiresAt: string | undefined, now: Date = new Date()): boolean {
  if (!expiresAt) return false
  return isAfter(now, new Date(expiresAt))
}

export function getRemainingMinutes(expiresAt: string, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / 60000))
}

export function getMaxEndDate(startDate: DateString): DateString {
  return addDaysToDateString(startDate, MAX_RENTAL_DAYS)
}
