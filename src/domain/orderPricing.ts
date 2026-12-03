import type { Order, PriceQuote } from './types'

/**
 * 历史订单与新订单的统一报价读取入口。
 * 只读取已冻结快照，绝不重新计算历史金额。
 */
export function getOrderPricing(order: Order): PriceQuote {
  return order.pricingSnapshot ?? order.quote
}
