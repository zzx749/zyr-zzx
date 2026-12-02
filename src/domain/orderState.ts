import type { OrderStatus } from './types'

export type OrderAction =
  | 'PAY'
  | 'CANCEL'
  | 'CONFIRM'
  | 'PICKUP'
  | 'REQUEST_EXTENSION'
  | 'APPROVE_EXTENSION'
  | 'REQUEST_EARLY_RETURN'
  | 'APPROVE_EARLY_RETURN'
  | 'RETURN'
  | 'REBOOK'

export interface OrderStatusMeta {
  label: string
  description: string
  tone: 'warning' | 'brand' | 'success' | 'neutral' | 'danger' | 'info'
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  PENDING_PAYMENT: {
    label: '待支付',
    description: '订单已创建，请在 15 分钟内完成模拟支付。',
    tone: 'warning',
  },
  PENDING_CONFIRMATION: {
    label: '待确认',
    description: '等待车主确认租赁申请。',
    tone: 'info',
  },
  AWAITING_PICKUP: {
    label: '待取车',
    description: '车主已确认，请按预约时间取车。',
    tone: 'brand',
  },
  IN_USE: {
    label: '租赁中',
    description: '车辆使用中，可申请续租或提交还车申请。',
    tone: 'success',
  },
  RETURN_REQUESTED: {
    label: '待还车',
    description: '还车申请已提交，等待车主确认交接。',
    tone: 'warning',
  },
  COMPLETED: {
    label: '已完成',
    description: '车辆已归还，订单结束。',
    tone: 'neutral',
  },
  CANCELLED: {
    label: '已取消',
    description: '订单已取消，相关库存与优惠券已释放。',
    tone: 'danger',
  },
}

export const ORDER_STATUS_ORDER: OrderStatus[] = [
  'PENDING_PAYMENT',
  'PENDING_CONFIRMATION',
  'AWAITING_PICKUP',
  'IN_USE',
  'RETURN_REQUESTED',
  'COMPLETED',
  'CANCELLED',
]

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['PENDING_CONFIRMATION', 'CANCELLED'],
  PENDING_CONFIRMATION: ['AWAITING_PICKUP', 'CANCELLED'],
  AWAITING_PICKUP: ['IN_USE', 'CANCELLED'],
  IN_USE: ['RETURN_REQUESTED', 'COMPLETED'],
  RETURN_REQUESTED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export function isTerminalStatus(status: OrderStatus): boolean {
  return status === 'COMPLETED' || status === 'CANCELLED'
}

export function canCancel(status: OrderStatus): boolean {
  return (
    status === 'PENDING_PAYMENT' ||
    status === 'PENDING_CONFIRMATION' ||
    status === 'AWAITING_PICKUP'
  )
}

export function canPay(status: OrderStatus): boolean {
  return status === 'PENDING_PAYMENT'
}

export function getAvailableActions(status: OrderStatus): OrderAction[] {
  switch (status) {
    case 'PENDING_PAYMENT':
      return ['PAY', 'CANCEL']
    case 'PENDING_CONFIRMATION':
      return ['CANCEL']
    case 'AWAITING_PICKUP':
      return ['PICKUP', 'CANCEL']
    case 'IN_USE':
      return ['REQUEST_EXTENSION', 'REQUEST_EARLY_RETURN', 'RETURN']
    case 'RETURN_REQUESTED':
      return []
    case 'COMPLETED':
    case 'CANCELLED':
      return ['REBOOK']
  }
}

export const ORDER_ACTION_LABELS: Record<OrderAction, string> = {
  PAY: '继续支付',
  CANCEL: '取消订单',
  CONFIRM: '确认订单',
  PICKUP: '确认取车',
  REQUEST_EXTENSION: '申请续租',
  APPROVE_EXTENSION: '通过续租',
  REQUEST_EARLY_RETURN: '提交还车申请',
  APPROVE_EARLY_RETURN: '确认还车',
  RETURN: '归还车辆',
  REBOOK: '再次租赁',
}
