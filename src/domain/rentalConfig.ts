import type { RentalPlan } from './types'

/** 预约时间选择粒度。 */
export const TIME_SLOT_MINUTES = 30

/** 小时租最短时长。 */
export const MIN_HOURLY_RENTAL_MINUTES = 60

/** 超时免费宽限期。 */
export const OVERTIME_GRACE_MINUTES = 30

/** 车主接受申请后的支付有效期。 */
export const PAYMENT_WINDOW_MINUTES = 15

/** 保险按每满或不足 24 小时计 1 天。 */
export const INSURANCE_DAY_MINUTES = 24 * 60

/**
 * 各套餐的标准时长（分钟）。
 * HALF_DAY 与 DAY 都是连续 24 小时，但它们是独立套餐，不能合并。
 */
export const RENTAL_PLAN_MINUTES: Record<RentalPlan, number> = {
  HOUR: 60,
  HALF_DAY: 24 * 60,
  DAY: 24 * 60,
  WEEK: 7 * 24 * 60,
  MONTH: 30 * 24 * 60,
}

/** 时间统一按 UTC 存储，界面按 Asia/Shanghai 展示。 */
export const TIME_ZONE = 'Asia/Shanghai'

/** 中国标准时间固定 UTC+8，不涉及夏令时。 */
export const SHANGHAI_UTC_OFFSET_MINUTES = 8 * 60

export const RENTAL_PLAN_LABELS: Record<RentalPlan, string> = {
  HOUR: '小时租',
  HALF_DAY: '半日租',
  DAY: '日租',
  WEEK: '周租',
  MONTH: '月租',
}
