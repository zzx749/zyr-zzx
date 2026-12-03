import type { MoneyCents, PriceQuote } from '@/domain/types'

/**
 * 历史演示订单的固定报价快照。
 * 后续计价算法升级不得改变这些金额，因此这里不调用 calculateQuote。
 */
function dayQuote(
  days: number,
  dailyCents: MoneyCents,
  depositCents: MoneyCents,
): PriceQuote {
  const rentSubtotalCents = days * dailyCents
  return {
    rentalDays: days,
    planLines: [
      {
        type: 'DAY',
        quantity: days,
        unitCents: dailyCents,
        subtotalCents: rentSubtotalCents,
      },
    ],
    baseRentCents: rentSubtotalCents,
    rentSubtotalCents,
    packageDiscountCents: 0,
    insuranceSelected: false,
    insuranceCents: 0,
    oneWayFeeCents: 0,
    couponDiscountCents: 0,
    depositCents,
    amountDueCents: rentSubtotalCents,
    totalChargeCents: rentSubtotalCents + depositCents,
  }
}

export const legacySeedQuotes: Record<number, PriceQuote> = {
  1: dayQuote(2, 4900, 60000), // bike-s2
  2: dayQuote(5, 6300, 85000), // bike-v2
  3: dayQuote(5, 7500, 95000), // bike-x1
  4: dayQuote(3, 7900, 100000), // bike-x3
  5: dayQuote(3, 4500, 55000), // bike-s1
  6: dayQuote(3, 6500, 85000), // bike-c2
}
