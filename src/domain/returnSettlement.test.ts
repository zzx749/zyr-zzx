import { describe, expect, it } from 'vitest'
import {
  calculateReturnSettlement,
  getBillableOvertimeHours,
  getOvertimeMinutes,
} from './returnSettlement'

const agreedEndAt = '2026-12-04T09:00:00+08:00'

function after(minutes: number, seconds = 0): string {
  return new Date(
    Date.parse(agreedEndAt) + minutes * 60_000 + seconds * 1_000,
  ).toISOString()
}

describe('overtime calculation', () => {
  it('charges 0 for early, on-time, and within the 30-minute grace period', () => {
    expect(getOvertimeMinutes(agreedEndAt, after(-10))).toBe(0)
    expect(getOvertimeMinutes(agreedEndAt, after(0))).toBe(0)
    expect(getOvertimeMinutes(agreedEndAt, after(1))).toBe(1)
    expect(getBillableOvertimeHours(1)).toBe(0)
    expect(getBillableOvertimeHours(29)).toBe(0)
    expect(getBillableOvertimeHours(30)).toBe(0)
  })

  it('rounds full overtime minutes up without subtracting the grace period', () => {
    expect(getBillableOvertimeHours(31)).toBe(1)
    expect(getBillableOvertimeHours(60)).toBe(1)
    expect(getBillableOvertimeHours(61)).toBe(2)
    expect(getBillableOvertimeHours(90)).toBe(2)
    expect(getBillableOvertimeHours(120)).toBe(2)
    expect(getBillableOvertimeHours(121)).toBe(3)
  })

  it('treats any partial minute beyond 30 as overtime', () => {
    expect(getOvertimeMinutes(agreedEndAt, after(30, 1))).toBe(31)
    expect(getBillableOvertimeHours(31)).toBe(1)
  })

  it('calculates integer overtime fees from the real hourly price', () => {
    const settlement = calculateReturnSettlement({
      agreedEndAt,
      actualEndAt: after(90),
      hourlyCents: 1000,
      now: new Date('2026-12-04T10:00:00+08:00'),
    })

    expect(settlement.status).toBe('CALCULATED')
    expect(settlement.graceMinutes).toBe(30)
    expect(settlement.overtimeMinutes).toBe(90)
    expect(settlement.billedOvertimeHours).toBe(2)
    expect(settlement.hourlyRateCents).toBe(1000)
    expect(settlement.overtimeFeeCents).toBe(2000)
    expect(Number.isInteger(settlement.overtimeFeeCents)).toBe(true)
  })

  it('returns 0 fee when no overtime is billable', () => {
    const settlement = calculateReturnSettlement({
      agreedEndAt,
      actualEndAt: after(30),
      hourlyCents: 1000,
    })

    expect(settlement.status).toBe('CALCULATED')
    expect(settlement.overtimeMinutes).toBe(30)
    expect(settlement.billedOvertimeHours).toBe(0)
    expect(settlement.overtimeFeeCents).toBe(0)
  })

  it('enters negotiation without a valid hourly price and never fakes 0', () => {
    for (const hourlyCents of [undefined, 0, -100]) {
      const settlement = calculateReturnSettlement({
        agreedEndAt,
        actualEndAt: after(90),
        hourlyCents,
      })

      expect(settlement.status).toBe('NEGOTIATION_REQUIRED')
      expect(settlement.overtimeMinutes).toBe(90)
      expect(settlement.billedOvertimeHours).toBe(2)
      expect(settlement.hourlyRateCents).toBeUndefined()
      expect(settlement.overtimeFeeCents).toBeUndefined()
      expect(settlement.note).toBeTruthy()
    }
  })

  it('keeps agreed and actual times separate', () => {
    const actualEndAt = after(90)
    const settlement = calculateReturnSettlement({
      agreedEndAt,
      actualEndAt,
      hourlyCents: 1000,
    })

    expect(settlement.agreedEndAt).toBe(agreedEndAt)
    expect(settlement.actualEndAt).toBe(actualEndAt)
  })
})
