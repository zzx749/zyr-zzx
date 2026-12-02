import { getCouponEligibility } from './coupon'
import type {
  BikeModel,
  BikePricing,
  Coupon,
  MoneyCents,
  PlanLine,
  PriceQuote,
} from './types'

export const ONE_WAY_FEE_CENTS = 2000

interface PlanCandidate {
  months: number
  weeks: number
  days: number
  totalCents: MoneyCents
  blockCount: number
  longTermScore: number
}

export function optimizePlan(
  rentalDays: number,
  pricing: BikePricing,
): { lines: PlanLine[]; totalCents: MoneyCents } {
  if (!Number.isInteger(rentalDays) || rentalDays < 1) {
    throw new Error('rentalDays must be a positive integer')
  }

  const { dailyCents, weeklyCents, monthlyCents } = pricing

  let best: PlanCandidate = {
    months: 0,
    weeks: 0,
    days: rentalDays,
    totalCents: rentalDays * dailyCents,
    blockCount: 1,
    longTermScore: 1,
  }

  for (let months = 0; months <= Math.floor(rentalDays / 30); months += 1) {
    for (let weeks = 0; weeks <= Math.floor((rentalDays - months * 30) / 7); weeks += 1) {
      const days = rentalDays - months * 30 - weeks * 7
      const totalCents =
        months * monthlyCents + weeks * weeklyCents + days * dailyCents
      const blockCount = months + weeks + (days > 0 ? 1 : 0)
      const longTermScore = months * 3 + weeks * 2 + (days > 0 ? 1 : 0)

      const isBetter =
        totalCents < best.totalCents ||
        (totalCents === best.totalCents && blockCount < best.blockCount) ||
        (totalCents === best.totalCents &&
          blockCount === best.blockCount &&
          longTermScore > best.longTermScore)

      if (isBetter) {
        best = { months, weeks, days, totalCents, blockCount, longTermScore }
      }
    }
  }

  const lines: PlanLine[] = []

  if (best.months > 0) {
    lines.push({
      type: 'MONTH',
      quantity: best.months,
      unitCents: monthlyCents,
      subtotalCents: best.months * monthlyCents,
    })
  }

  if (best.weeks > 0) {
    lines.push({
      type: 'WEEK',
      quantity: best.weeks,
      unitCents: weeklyCents,
      subtotalCents: best.weeks * weeklyCents,
    })
  }

  if (best.days > 0) {
    lines.push({
      type: 'DAY',
      quantity: best.days,
      unitCents: dailyCents,
      subtotalCents: best.days * dailyCents,
    })
  }

  return { lines, totalCents: best.totalCents }
}

export interface QuoteInput {
  bike: BikeModel
  rentalDays: number
  insuranceSelected: boolean
  isOneWay: boolean
  coupon?: Coupon | null
  now?: Date
}

export function calculateQuote(input: QuoteInput): PriceQuote {
  const {
    bike,
    rentalDays,
    insuranceSelected,
    isOneWay,
    coupon = null,
    now = new Date(),
  } = input

  const plan = optimizePlan(rentalDays, bike.pricing)
  const baseRentCents = bike.pricing.dailyCents * rentalDays
  const rentSubtotalCents = plan.totalCents
  const packageDiscountCents = Math.max(0, baseRentCents - rentSubtotalCents)
  const insuranceCents = insuranceSelected
    ? bike.pricing.insuranceDailyCents * rentalDays
    : 0
  const oneWayFeeCents = isOneWay ? ONE_WAY_FEE_CENTS : 0

  const couponDiscountCents = coupon
    ? getCouponEligibility(
        coupon,
        rentSubtotalCents,
        bike.category,
        now,
      ).discountCents
    : 0

  const amountDueCents = Math.max(
    0,
    rentSubtotalCents -
      couponDiscountCents +
      insuranceCents +
      oneWayFeeCents,
  )

  return {
    rentalDays,
    planLines: plan.lines,
    baseRentCents,
    rentSubtotalCents,
    packageDiscountCents,
    insuranceSelected,
    insuranceCents,
    oneWayFeeCents,
    couponDiscountCents,
    depositCents: bike.pricing.depositCents,
    amountDueCents,
    totalChargeCents: amountDueCents + bike.pricing.depositCents,
  }
}

export function calculateExtensionAdjustment(oldQuote: PriceQuote, newQuote: PriceQuote) {
  return {
    rentDeltaCents: newQuote.rentSubtotalCents - oldQuote.rentSubtotalCents,
    insuranceDeltaCents: newQuote.insuranceCents - oldQuote.insuranceCents,
    adjustmentCents: newQuote.amountDueCents - oldQuote.amountDueCents,
  }
}

export function formatPlanLines(lines: PlanLine[]): string {
  return lines
    .map((line) => {
      if (line.type === 'MONTH') return `${line.quantity} 个月`
      if (line.type === 'WEEK') return `${line.quantity} 周`
      return `${line.quantity} 天`
    })
    .join(' + ')
}

export function isPricingSane(pricing: BikePricing): boolean {
  return (
    pricing.dailyCents > 0 &&
    pricing.weeklyCents > 0 &&
    pricing.monthlyCents > 0 &&
    pricing.weeklyCents < pricing.dailyCents * 7 &&
    pricing.monthlyCents < pricing.dailyCents * 30 &&
    pricing.monthlyCents < pricing.weeklyCents * 4 &&
    pricing.depositCents >= 0 &&
    pricing.insuranceDailyCents >= 0
  )
}
