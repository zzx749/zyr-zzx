import { describe, expect, it } from 'vitest'
import {
  eachDateInRentalRange,
  getRentalDays,
  validateRentalRange,
} from './dates'

const now = new Date(2026, 11, 2, 10, 0, 0)

describe('dates', () => {
  it('counts end date as exclusive', () => {
    expect(getRentalDays('2026-12-02', '2026-12-03')).toBe(1)
    expect(getRentalDays('2026-12-02', '2026-12-09')).toBe(7)
    expect(getRentalDays('2026-12-02', '2027-01-01')).toBe(30)
  })

  it('rejects invalid ranges', () => {
    expect(validateRentalRange('2026-12-02', '2026-12-02', now).valid).toBe(false)
    expect(validateRentalRange('2026-12-01', '2026-12-05', now).valid).toBe(false)
    expect(validateRentalRange('2026-12-02', '2027-04-01', now).valid).toBe(false)
  })

  it('accepts a valid range', () => {
    const result = validateRentalRange('2026-12-02', '2026-12-12', now)
    expect(result.valid).toBe(true)
    expect(result.days).toBe(10)
  })

  it('returns rental days for calendar and reservation calculations', () => {
    expect(eachDateInRentalRange('2026-12-02', '2026-12-05')).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ])
  })
})
