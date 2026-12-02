import type { Coupon } from '@/domain/types'

const validFrom = '2026-01-01T00:00:00+08:00'
const validTo = '2027-12-31T23:59:59+08:00'

export const coupons: Coupon[] = [
  {
    id: 'coupon-new-30',
    code: 'NEW30',
    title: '新客立减 ¥30',
    description: '首次租车可用，租金满 ¥199 减 ¥30。',
    type: 'FIXED',
    value: 3000,
    minSpendCents: 19900,
    validFrom,
    validTo,
    totalLimit: 5000,
    perUserLimit: 1,
  },
  {
    id: 'coupon-week-10',
    code: 'WEEK10',
    title: '周租 9 折',
    description: '周租及以上订单可用，最高减 ¥80。',
    type: 'PERCENT_OFF',
    value: 10,
    maxDiscountCents: 8000,
    minSpendCents: 29900,
    validFrom,
    validTo,
    totalLimit: 3000,
    perUserLimit: 1,
  },
  {
    id: 'coupon-long-100',
    code: 'LONG100',
    title: '长租立减 ¥100',
    description: '月租或长周期订单可用，租金满 ¥899 减 ¥100。',
    type: 'FIXED',
    value: 10000,
    minSpendCents: 89900,
    validFrom,
    validTo,
    totalLimit: 1000,
    perUserLimit: 1,
  },
  {
    id: 'coupon-range-80',
    code: 'RANGE80',
    title: '长续航专享 ¥80',
    description: '仅长续航车型可用，租金满 ¥699 减 ¥80。',
    type: 'FIXED',
    value: 8000,
    minSpendCents: 69900,
    applicableCategories: ['LONG_RANGE'],
    validFrom,
    validTo,
    totalLimit: 1000,
    perUserLimit: 1,
  },
  {
    id: 'coupon-expired-20',
    code: 'EARLY20',
    title: '早鸟立减 ¥20',
    description: '演示用已过期优惠券。',
    type: 'FIXED',
    value: 2000,
    minSpendCents: 9900,
    validFrom: '2025-01-01T00:00:00+08:00',
    validTo: '2025-12-31T23:59:59+08:00',
    totalLimit: 1000,
    perUserLimit: 1,
  },
]

export function getCouponById(id: string): Coupon | undefined {
  return coupons.find((coupon) => coupon.id === id)
}
