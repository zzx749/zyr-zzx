import type {
  Order,
  PersistedState,
  PersistedStateV1,
} from '@/domain/types'

export const STATE_BACKUP_KEY = 'greenride.state.v1.backup'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/**
 * 迁移前备份原始 v1 数据。
 * 已存在备份时不覆盖，满足重复迁移/回滚需求。
 */
export function backupStateV1(
  storage: StorageLike,
  raw: string,
  backupKey: string = STATE_BACKUP_KEY,
): 'created' | 'exists' {
  if (storage.getItem(backupKey) !== null) return 'exists'
  storage.setItem(backupKey, raw)
  return 'created'
}

function migrateOrder(order: Order): Order {
  if (!order || typeof order !== 'object') {
    throw new Error('Invalid order in persisted state')
  }
  if (order.schemaVersion === 2) return order

  // 旧订单的 PENDING_PAYMENT / PENDING_CONFIRMATION 语义与新系统不同。
  // 这里只补充兼容标记，绝不改状态、不伪造接受/支付事件。
  return {
    ...order,
    schemaVersion: 1,
    legacyStatus: order.legacyStatus ?? order.status,
  }
}

/**
 * 纯函数 v1 → v2 迁移。
 * - 只补充 schemaVersion / legacyStatus 和状态版本；
 * - 不修改任何金额、支付、退款、佣金或结算数据；
 * - 幂等：对已迁移数据再次执行不会产生变化。
 */
export function migrateStateV1ToV2(
  state: PersistedStateV1,
): PersistedState {
  if (!state || typeof state !== 'object' || !Array.isArray(state.orders)) {
    throw new Error('Invalid persisted state')
  }
  if (state.version === 2) {
    return state as PersistedState
  }
  if (state.version !== 1) {
    throw new Error(`Unsupported state version: ${String(state.version)}`)
  }

  return {
    ...state,
    version: 2,
    orders: state.orders.map(migrateOrder),
  }
}
