import { describe, expect, it } from 'vitest'
import { bikes } from '@/data/bikes'
import { coupons } from '@/data/coupons'
import { createSeedState } from '@/data/seed'
import { legacySeedQuotes } from '@/data/legacySeedQuotes'
import { getOrderPricing } from './orderPricing'
import {
  buildPlanOptions,
  createOrderPricingSnapshot,
  type CreateRentalQuoteInput,
  type PlanOption,
} from './pricing'
import type { BikeModel, BikePricing } from './types'

const now = new Date('2026-12-02T10:00:00.000Z')
const startAt = '2026-12-03T10:00:00.000Z'

const basePricing: BikePricing = {
  hourlyCents: 1000,
  halfDayCents: 10000,
  dailyCents: 12000,
  weeklyCents: 50000,
  monthlyCents: 180000,
  depositCents: 50000,
  insuranceDailyCents: 500,
}

const testBike: BikeModel = {
  ...bikes[0],
  pricing: basePricing,
}

function endAfter(minutes: number): string {
  return new Date(Date.parse(startAt) + minutes * 60_000).toISOString()
}

function planOptions(
  minutes: number,
  pricing: BikePricing = basePricing,
) {
  const result = buildPlanOptions({
    startAt,
    endAt: endAfter(minutes),
    pricing,
  })
  if (!result.ok) throw new Error(result.message)
  return result
}

function quoteFor(
  minutes: number,
  overrides: Partial<
    Omit<CreateRentalQuoteInput, 'startAt' | 'endAt' | 'bike'>
  > = {},
) {
  const result = createOrderPricingSnapshot({
    startAt,
    endAt: endAfter(minutes),
    bike: testBike,
    insuranceSelected: false,
    now,
    ...overrides,
  })
  if (!result.ok) throw new Error(result.message)
  return result
}

function findOption(
  options: PlanOption[],
  id: string,
): PlanOption | undefined {
  return options.find((option) => option.id === id)
}

describe('five-plan basic duration pricing', () => {
  it('prices 1 hour, 1.5 hours, 2 hours and 2.5 hours with ceil hours', () => {
    expect(quoteFor(60).quote.rentSubtotalCents).toBe(1000)
    expect(quoteFor(90).quote.rentSubtotalCents).toBe(2000)
    expect(quoteFor(120).quote.rentSubtotalCents).toBe(2000)
    expect(quoteFor(150).quote.rentSubtotalCents).toBe(3000)

    const oneAndHalf = quoteFor(90)
    expect(oneAndHalf.quote.durationMinutes).toBe(90)
    expect(oneAndHalf.quote.endAt).toBe(endAfter(90))
    expect(oneAndHalf.quote.planLines[0].billedHours).toBe(2)
    expect(oneAndHalf.quote.planLines[0].coveredMinutes).toBe(90)
  })

  it('rejects rentals shorter than one hour and non-30-minute windows', () => {
    const tooShort = buildPlanOptions({
      startAt,
      endAt: endAfter(30),
      pricing: basePricing,
    })
    expect(tooShort.ok).toBe(false)
    if (!tooShort.ok) expect(tooShort.reason).toBe('BELOW_MIN_DURATION')

    const misaligned = buildPlanOptions({
      startAt: '2026-12-03T10:15:00.000Z',
      endAt: endAfter(60),
      pricing: basePricing,
    })
    expect(misaligned.ok).toBe(false)
    if (!misaligned.ok) expect(misaligned.reason).toBe('INVALID_WINDOW')
  })

  it('covers 24, 30, 168, 720 and more-than-720-hour durations exactly', () => {
    const day = planOptions(1440)
    expect(findOption(day.options, 'HALF_DAY:1')?.rentCents).toBe(10000)
    expect(findOption(day.options, 'DAY:1')?.rentCents).toBe(12000)
    expect(findOption(day.options, 'HOUR:1440:24')?.rentCents).toBe(24000)
    expect(day.recommendedPlanId).toBe('HALF_DAY:1')

    const thirtyHours = planOptions(1800)
    expect(findOption(thirtyHours.options, 'HALF_DAY:1+HOUR:360:6')?.rentCents).toBe(16000)
    expect(findOption(thirtyHours.options, 'DAY:1+HOUR:360:6')?.rentCents).toBe(18000)
    expect(findOption(thirtyHours.options, 'HOUR:1800:30')?.rentCents).toBe(30000)
    expect(thirtyHours.recommendedPlanId).toBe('HALF_DAY:1+HOUR:360:6')

    const week = planOptions(10080)
    expect(findOption(week.options, 'WEEK:1')?.rentCents).toBe(50000)
    expect(week.recommendedPlanId).toBe('WEEK:1')

    const month = planOptions(43200)
    expect(findOption(month.options, 'MONTH:1')?.rentCents).toBe(180000)
    expect(month.recommendedPlanId).toBe('MONTH:1')

    const overMonth = planOptions(744 * 60)
    const mixed = findOption(overMonth.options, 'MONTH:1+HALF_DAY:1')
    expect(mixed?.rentCents).toBe(190000)
    expect(mixed?.coveredMinutes).toBe(744 * 60)
    expect(overMonth.recommendedPlanId).toBe('MONTH:1+HALF_DAY:1')
  })

  it('supports WEEK + HOUR, MONTH + HOUR and 24.5-hour remainder coverage', () => {
    const weekPlus = planOptions(170 * 60)
    expect(findOption(weekPlus.options, 'WEEK:1+HOUR:120:2')?.rentCents).toBe(52000)

    const monthPlus = planOptions(722 * 60)
    expect(findOption(monthPlus.options, 'MONTH:1+HOUR:120:2')?.rentCents).toBe(182000)

    const halfDayPlus = planOptions(1470)
    const option = findOption(halfDayPlus.options, 'HALF_DAY:1+HOUR:30:1')
    expect(option?.rentCents).toBe(11000)
    expect(option?.coveredMinutes).toBe(1470)
  })

  it('keeps every generated combination exact and non-overlapping', () => {
    const result = planOptions(744 * 60)
    for (const option of result.options) {
      expect(
        option.items.reduce((sum, item) => sum + item.coveredMinutes, 0),
      ).toBe(option.coveredMinutes)
      expect(option.coveredMinutes).toBe(744 * 60)
      expect(option.items.reduce((sum, item) => sum + item.amountCents, 0)).toBe(
        option.rentCents,
      )
    }
  })
})

describe('five-plan combination and missing prices', () => {
  it('does not use missing half-day price or treat it as zero', () => {
    const withoutHalfDay: BikePricing = {
      ...basePricing,
      halfDayCents: undefined,
    }
    const result = planOptions(1440, withoutHalfDay)

    expect(result.options.some((option) => option.id === 'HALF_DAY:1')).toBe(false)
    expect(result.options.every((option) => option.rentCents > 0)).toBe(true)
    expect(result.recommendedPlanId).toBe('DAY:1')
  })

  it('returns a clear error when no combination can cover the duration', () => {
    const withoutHourly: BikePricing = {
      ...basePricing,
      hourlyCents: undefined,
    }
    const result = buildPlanOptions({
      startAt,
      endAt: endAfter(30 * 60),
      pricing: withoutHourly,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('NO_VALID_COMBINATION')
      expect(result.message.length).toBeGreaterThan(0)
    }
  })

  it('keeps tie ordering stable and marks all lowest-price options', () => {
    const tied: BikePricing = {
      ...basePricing,
      halfDayCents: 10000,
      dailyCents: 10000,
    }
    const first = planOptions(1440, tied)
    const second = planOptions(1440, tied)

    expect(first.options.map((option) => option.id)).toEqual(
      second.options.map((option) => option.id),
    )
    expect(first.recommendedPlanId).toBe('DAY:1')
    expect(findOption(first.options, 'DAY:1')?.isLowestPrice).toBe(true)
    expect(findOption(first.options, 'HALF_DAY:1')?.isLowestPrice).toBe(true)
  })

  it('preserves a manually selected plan instead of replacing it with recommendation', () => {
    const selectedId = 'DAY:1+HOUR:360:6'
    const result = quoteFor(30 * 60, { selectedPlanId: selectedId })

    expect(result.recommendedPlanId).toBe('HALF_DAY:1+HOUR:360:6')
    expect(result.selectedPlanId).toBe(selectedId)
    expect(result.quote.selectedPlanId).toBe(selectedId)
    expect(result.quote.rentalPlan).toBe('DAY')
    expect(result.quote.isMixedPlan).toBe(true)
    expect(result.quote.rentSubtotalCents).toBe(18000)
    expect(result.quote.planLines.map((line) => line.type)).toEqual([
      'DAY',
      'HOUR',
    ])
  })

  it('rejects an unavailable selected plan id', () => {
    const result = createOrderPricingSnapshot({
      startAt,
      endAt: endAfter(30 * 60),
      bike: testBike,
      insuranceSelected: false,
      selectedPlanId: 'NOT_A_PLAN',
      now,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('INVALID_SELECTED_PLAN')
  })
})

describe('five-plan insurance and amount split', () => {
  it('calculates insurance by total duration once', () => {
    expect(quoteFor(60, { insuranceSelected: true }).quote.insuranceDays).toBe(1)
    expect(quoteFor(1440, { insuranceSelected: true }).quote.insuranceDays).toBe(1)
    expect(quoteFor(1470, { insuranceSelected: true }).quote.insuranceDays).toBe(2)
    expect(quoteFor(2880, { insuranceSelected: true }).quote.insuranceDays).toBe(2)
    expect(quoteFor(2940, { insuranceSelected: true }).quote.insuranceDays).toBe(3)

    const thirtyHours = quoteFor(30 * 60, { insuranceSelected: true }).quote
    expect(thirtyHours.insuranceDays).toBe(2)
    expect(thirtyHours.insuranceCents).toBe(1000)
  })

  it('keeps rent, insurance, deposit, commission base and overtime separate', () => {
    const quote = quoteFor(1440, {
      insuranceSelected: true,
      commissionRate: 0.1,
    }).quote

    expect(quote.rentSubtotalCents).toBe(10000)
    expect(quote.insuranceCents).toBe(500)
    expect(quote.depositCents).toBe(50000)
    expect(quote.amountDueCents).toBe(10500)
    expect(quote.totalChargeCents).toBe(60500)
    expect(quote.commissionBaseCents).toBe(10000)
    expect(quote.commissionBaseAfterCouponCents).toBe(10000)
    expect(quote.commissionCents).toBe(1000)
    expect(quote.ownerReceivableCents).toBe(9000)
    expect(quote.ownerReceivableIsEstimate).toBe(true)
    expect(quote.overtimeFeeCents).toBe(0)
    expect(quote.discountCents).toBe(0)
  })

  it('keeps coupon discount separate and does not lose it', () => {
    const quote = quoteFor(168 * 60, {
      coupon: coupons[0],
      commissionRate: 0.1,
    }).quote

    expect(quote.rentSubtotalCents).toBe(50000)
    expect(quote.discountCents).toBe(3000)
    expect(quote.couponDiscountCents).toBe(3000)
    expect(quote.netRentCents).toBe(47000)
    expect(quote.amountDueCents).toBe(47000)
    expect(quote.commissionBaseCents).toBe(50000)
    expect(quote.commissionBaseAfterCouponCents).toBe(47000)
  })

  it('always uses integer cents and non-negative amounts', () => {
    const quote = quoteFor(2940, {
      insuranceSelected: true,
      coupon: coupons[0],
      commissionRate: 0.1,
    }).quote

    for (const value of [
      quote.rentSubtotalCents,
      quote.discountCents,
      quote.netRentCents,
      quote.insuranceCents,
      quote.depositCents,
      quote.overtimeFeeCents,
      quote.commissionBaseCents,
      quote.commissionCents,
      quote.amountDueCents,
      quote.totalChargeCents,
    ]) {
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('five-plan snapshot and historical compatibility', () => {
  it('does not mutate historical quote snapshots', () => {
    const before = JSON.stringify(legacySeedQuotes[2])
    quoteFor(1440, { insuranceSelected: true, commissionRate: 0.1 })
    expect(JSON.stringify(legacySeedQuotes[2])).toBe(before)
  })

  it('saves and reads a complete new pricing snapshot', () => {
    const result = quoteFor(1440, {
      insuranceSelected: true,
      commissionRate: 0.1,
    })
    const parsed = JSON.parse(JSON.stringify(result.quote))
    const order = { ...createSeedState(now).orders[0], pricingSnapshot: parsed }

    expect(getOrderPricing(order)).toEqual(result.quote)
    expect(parsed.selectedPlanId).toBe(result.selectedPlanId)
    expect(parsed.planLines.length).toBeGreaterThan(0)
    expect(parsed.couponAllocationStatus).toBe('UNCONFIRMED')
    expect(parsed.insuranceAllocationStatus).toBe('UNCONFIRMED')
  })

  it('keeps historical order pricing on the original quote', () => {
    const order = createSeedState(now).orders[0]
    expect(getOrderPricing(order)).toBe(order.quote)
    expect(order.pricingSnapshot).toBeUndefined()
  })
})
