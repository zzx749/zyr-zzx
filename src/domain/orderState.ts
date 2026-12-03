import type { OrderStatus } from './types'

export type OrderAction =
  | 'ACCEPT_REQUEST'
  | 'REJECT_REQUEST'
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
  PENDING_OWNER_ACCEPTANCE: {
    label: '等待车主接受',
    description: '预约申请已提交，等待车主确认租赁时间。',
    tone: 'info',
  },
  PENDING_PAYMENT: {
    label: '待支付',
    description: '等待租客完成模拟支付，超时后释放车辆时间段。',
    tone: 'warning',
  },
  PENDING_CONFIRMATION: {
    label: '待车主确认（历史）',
    description: '历史流程：已支付，等待车主确认。',
    tone: 'info',
  },
  REJECTED: {
    label: '车主已拒绝',
    description: '车主未接受本次预约申请，车辆时间段已释放。',
    tone: 'danger',
  },
  PAYMENT_EXPIRED: {
    label: '支付超时',
    description: '车主接受后未在支付期限内完成支付，时间段已释放。',
    tone: 'danger',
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
  'PENDING_OWNER_ACCEPTANCE',
  'PENDING_PAYMENT',
  'PENDING_CONFIRMATION',
  'AWAITING_PICKUP',
  'IN_USE',
  'RETURN_REQUESTED',
  'REJECTED',
  'PAYMENT_EXPIRED',
  'COMPLETED',
  'CANCELLED',
]

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_OWNER_ACCEPTANCE: ['PENDING_PAYMENT', 'REJECTED', 'CANCELLED'],
  PENDING_PAYMENT: [
    'AWAITING_PICKUP',
    'PAYMENT_EXPIRED',
    'PENDING_CONFIRMATION',
    'CANCELLED',
  ],
  PENDING_CONFIRMATION: ['AWAITING_PICKUP', 'CANCELLED'],
  REJECTED: [],
  PAYMENT_EXPIRED: [],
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
  return (
    status === 'COMPLETED' ||
    status === 'CANCELLED' ||
    status === 'REJECTED' ||
    status === 'PAYMENT_EXPIRED'
  )
}

export function canCancel(status: OrderStatus): boolean {
  return (
    status === 'PENDING_OWNER_ACCEPTANCE' ||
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
    case 'PENDING_OWNER_ACCEPTANCE':
      return ['ACCEPT_REQUEST', 'REJECT_REQUEST', 'CANCEL']
    case 'PENDING_PAYMENT':
      return ['PAY', 'CANCEL']
    case 'PENDING_CONFIRMATION':
      return ['CANCEL']
    case 'REJECTED':
    case 'PAYMENT_EXPIRED':
      return ['REBOOK']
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
  ACCEPT_REQUEST: '接受预约',
  REJECT_REQUEST: '拒绝预约',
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
