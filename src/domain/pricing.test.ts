import { describe, expect, it } from 'vitest'
import { bikes } from '@/data/bikes'
import { coupons } from '@/data/coupons'
import { calculateQuote, isPricingSane, optimizePlan } from './pricing'

const c1 = bikes[0]
const newUserCoupon = coupons[0]
const now = new Date(2026, 11, 2, 10, 0, 0)

describe('pricing', () => {
  it('uses the cheapest package combination', () => {
    expect(optimizePlan(1, c1.pricing).totalCents).toBe(5900)
    expect(optimizePlan(7, c1.pricing).totalCents).toBe(32900)
    expect(optimizePlan(10, c1.pricing).totalCents).toBe(50600)
    expect(optimizePlan(30, c1.pricing).totalCents).toBe(89900)
    expect(optimizePlan(35, c1.pricing).totalCents).toBe(119400)
    expect(optimizePlan(37, c1.pricing).totalCents).toBe(122800)
    expect(optimizePlan(90, c1.pricing).totalCents).toBe(269700)
  })

  it('keeps seed pricing sane', () => {
    for (const bike of bikes) {
      expect(isPricingSane(bike.pricing)).toBe(true)
    }
  })

  it('calculates a complete quote with insurance, one-way fee and coupon', () => {
    const quote = calculateQuote({
      bike: c1,
      rentalDays: 10,
      insuranceSelected: true,
      isOneWay: true,
      coupon: newUserCoupon,
      now,
    })

    expect(quote.baseRentCents).toBe(59000)
    expect(quote.rentSubtotalCents).toBe(50600)
    expect(quote.packageDiscountCents).toBe(8400)
    expect(quote.insuranceCents).toBe(5000)
    expect(quote.oneWayFeeCents).toBe(2000)
    expect(quote.couponDiscountCents).toBe(3000)
    expect(quote.amountDueCents).toBe(54600)
    expect(quote.depositCents).toBe(80000)
    expect(quote.totalChargeCents).toBe(134600)
  })

  it('keeps the quote sum consistent', () => {
    const quote = calculateQuote({
      bike: c1,
      rentalDays: 37,
      insuranceSelected: false,
      isOneWay: false,
      coupon: null,
      now,
    })

    expect(quote.amountDueCents).toBe(
      quote.rentSubtotalCents +
        quote.insuranceCents +
        quote.oneWayFeeCents -
        quote.couponDiscountCents,
    )
    expect(quote.totalChargeCents).toBe(
      quote.amountDueCents + quote.depositCents,
    )
  })
})
