import type {
  BikeCategory,
  Coupon,
  CouponEligibility,
  MoneyCents,
  UserCoupon,
} from './types'

export function isCouponCurrentlyValid(coupon: Coupon, now: Date = new Date()): boolean {
  const nowTime = now.getTime()
  return (
    new Date(coupon.validFrom).getTime() <= nowTime &&
    nowTime <= new Date(coupon.validTo).getTime()
  )
}

export function getCouponEligibility(
  coupon: Coupon,
  rentSubtotalCents: MoneyCents,
  category?: BikeCategory,
  now: Date = new Date(),
): CouponEligibility {
  if (!isCouponCurrentlyValid(coupon, now)) {
    return { eligible: false, discountCents: 0, reason: '优惠券已过期或尚未生效' }
  }

  if (coupon.minSpendCents > 0 && rentSubtotalCents < coupon.minSpendCents) {
    return {
      eligible: false,
      discountCents: 0,
      reason: `租金满 ${formatThreshold(coupon.minSpendCents)} 可用`,
    }
  }

  if (
    coupon.applicableCategories?.length &&
    category &&
    !coupon.applicableCategories.includes(category)
  ) {
    return { eligible: false, discountCents: 0, reason: '该优惠券不适用于此车型分类' }
  }

  let discountCents = 0

  if (coupon.type === 'FIXED') {
    discountCents = coupon.value
  } else {
    discountCents = Math.floor((rentSubtotalCents * coupon.value) / 100)
    if (coupon.maxDiscountCents !== undefined) {
      discountCents = Math.min(discountCents, coupon.maxDiscountCents)
    }
  }

  discountCents = Math.max(0, Math.min(discountCents, rentSubtotalCents))

  if (discountCents <= 0) {
    return { eligible: false, discountCents: 0, reason: '当前订单暂无可抵扣金额' }
  }

  return { eligible: true, discountCents }
}

export function isUserCouponAvailable(userCoupon: UserCoupon): boolean {
  return userCoupon.status === 'AVAILABLE'
}

export function getCouponValueLabel(coupon: Coupon): string {
  if (coupon.type === 'FIXED') {
    return `¥${Math.round(coupon.value / 100)}`
  }
  return `${(100 - coupon.value) / 10} 折`
}

function formatThreshold(cents: MoneyCents): string {
  return `¥${Math.round(cents / 100)}`
}
