import { describe, expect, it } from 'vitest'
import {
  areIntervalsAdjacent,
  formatShanghaiDateTime,
  getDurationMinutes,
  getInsuranceDays,
  getPlanDurationMinutes,
  isHalfOpenOverlap,
  isSlotAligned,
  isValidIsoDateTime,
  parseShanghaiDateTime,
  validateRentalWindow,
} from './rentalTime'

describe('rentalTime', () => {
  it('validates ISO times and 30-minute slots', () => {
    expect(isValidIsoDateTime('2026-12-03T10:00:00.000Z')).toBe(true)
    expect(isValidIsoDateTime('not-a-date')).toBe(false)
    expect(isSlotAligned('2026-12-03T10:00:00.000Z')).toBe(true)
    expect(isSlotAligned('2026-12-03T10:30:00.000Z')).toBe(true)
    expect(isSlotAligned('2026-12-03T10:15:00.000Z')).toBe(false)
    expect(isSlotAligned('2026-12-03T10:00:30.000Z')).toBe(false)
  })

  it('calculates duration across days', () => {
    const start = parseShanghaiDateTime('2026-12-03T22:30')
    const end = parseShanghaiDateTime('2026-12-04T02:00')
    expect(start).toBeTruthy()
    expect(end).toBeTruthy()
    expect(getDurationMinutes(start!, end!)).toBe(210)
  })

  it('rejects invalid windows and accepts valid 30-minute ranges', () => {
    expect(
      validateRentalWindow('bad', '2026-12-03T12:00:00.000Z').reason,
    ).toBe('INVALID_FORMAT')
    expect(
      validateRentalWindow(
        '2026-12-03T10:15:00.000Z',
        '2026-12-03T12:00:00.000Z',
      ).reason,
    ).toBe('NOT_SLOT_ALIGNED')
    expect(
      validateRentalWindow(
        '2026-12-03T12:00:00.000Z',
        '2026-12-03T10:00:00.000Z',
      ).reason,
    ).toBe('END_NOT_AFTER_START')

    const valid = validateRentalWindow(
      '2026-12-03T10:00:00.000Z',
      '2026-12-03T11:30:00.000Z',
    )
    expect(valid.valid).toBe(true)
    expect(valid.minutes).toBe(90)
  })

  it('uses half-open overlap and allows adjacent intervals', () => {
    expect(
      isHalfOpenOverlap(
        '2026-12-03T10:00:00.000Z',
        '2026-12-03T12:00:00.000Z',
        '2026-12-03T11:00:00.000Z',
        '2026-12-03T13:00:00.000Z',
      ),
    ).toBe(true)

    expect(
      isHalfOpenOverlap(
        '2026-12-03T10:00:00.000Z',
        '2026-12-03T12:00:00.000Z',
        '2026-12-03T12:00:00.000Z',
        '2026-12-03T14:00:00.000Z',
      ),
    ).toBe(false)

    expect(
      areIntervalsAdjacent(
        '2026-12-03T10:00:00.000Z',
        '2026-12-03T12:00:00.000Z',
        '2026-12-03T12:00:00.000Z',
        '2026-12-03T14:00:00.000Z',
      ),
    ).toBe(true)
  })

  it('calculates insurance days by rounding up each 24 hours', () => {
    expect(getInsuranceDays(0)).toBe(0)
    expect(getInsuranceDays(30)).toBe(1)
    expect(getInsuranceDays(1)).toBe(1)
    expect(getInsuranceDays(24 * 60)).toBe(1)
    expect(getInsuranceDays(24 * 60 + 1)).toBe(2)
    expect(getInsuranceDays(48 * 60)).toBe(2)
  })

  it('exposes standard durations for all five plans', () => {
    expect(getPlanDurationMinutes('HOUR')).toBe(60)
    expect(getPlanDurationMinutes('HALF_DAY')).toBe(1440)
    expect(getPlanDurationMinutes('DAY')).toBe(1440)
    expect(getPlanDurationMinutes('WEEK')).toBe(10080)
    expect(getPlanDurationMinutes('MONTH')).toBe(43200)
  })

  it('formats UTC storage as Asia/Shanghai display time', () => {
    expect(formatShanghaiDateTime('2026-12-03T10:30:00.000Z')).toBe(
      '2026-12-03 18:30',
    )
    expect(parseShanghaiDateTime('2026-12-03T18:30')).toBe(
      '2026-12-03T10:30:00.000Z',
    )
    expect(parseShanghaiDateTime('2026-02-30T18:30')).toBeNull()
  })
})
