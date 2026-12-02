import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { expirePendingPaymentOrders } from '@/domain/orderExpiry'
import type {
  CreateOrderInput,
} from '@/features/orders/orderService'
import {
  approveEarlyReturn as approveEarlyReturnService,
  approveExtension as approveExtensionService,
  cancelOrder as cancelOrderService,
  claimCoupon as claimCouponService,
  confirmOrder as confirmOrderService,
  confirmReturnByStore as confirmReturnByStoreService,
  createOrder as createOrderService,
  getOrdersForUser,
  getOrderForUser,
  payOrder as payOrderService,
  pickupOrder as pickupOrderService,
  requestEarlyReturn as requestEarlyReturnService,
  requestExtension as requestExtensionService,
  returnOrder as returnOrderService,
} from '@/features/orders/orderService'
import {
  createPasswordSalt,
  hashPassword,
  isValidPassword,
  isValidPhone,
  normalizePhone,
} from '@/features/auth/authService'
import type {
  Order,
  PersistedStateV1,
  User,
  UserCoupon,
} from '@/domain/types'
import { createId } from '@/lib/id'
import { loadAppState, resetAppState, saveAppState } from '@/lib/storage'

export interface ActionResult {
  ok: boolean
  message?: string
  orderId?: string
}

export type ToggleFavoriteResult = 'added' | 'removed' | 'auth-required'

interface RegisterInput {
  name: string
  phone: string
  password: string
}

interface AppDataContextValue {
  state: PersistedStateV1
  currentUser: User | null
  refreshExpiredOrders: () => void
  login: (phone: string, password: string) => Promise<ActionResult>
  register: (input: RegisterInput) => Promise<ActionResult>
  logout: () => void
  updateProfile: (input: { name: string; email?: string }) => ActionResult
  toggleFavorite: (bikeId: string) => ToggleFavoriteResult
  isFavorite: (bikeId: string) => boolean
  claimCoupon: (couponId: string) => ActionResult
  createOrder: (input: Omit<CreateOrderInput, 'userId'>) => ActionResult
  payOrder: (orderId: string) => ActionResult
  cancelOrder: (orderId: string, reason: string) => ActionResult
  confirmOrder: (orderId: string) => ActionResult
  pickupOrder: (orderId: string) => ActionResult
  confirmReturnByStore: (orderId: string) => ActionResult
  returnOrder: (orderId: string) => ActionResult
  requestExtension: (orderId: string, newEndDate: string) => ActionResult
  approveExtension: (orderId: string, requestId: string) => ActionResult
  requestEarlyReturn: (orderId: string) => ActionResult
  approveEarlyReturn: (orderId: string) => ActionResult
  getOrder: (orderId: string) => Order | undefined
  getUserOrders: () => Order[]
  resetDemoData: () => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

function toErrorResult(error: unknown): ActionResult {
  return {
    ok: false,
    message: error instanceof Error ? error.message : '操作失败，请稍后重试。',
  }
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedStateV1>(() => loadAppState())
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const commit = useCallback((next: PersistedStateV1) => {
    const committed = { ...next, updatedAt: new Date().toISOString() }
    stateRef.current = committed
    setState(committed)
    saveAppState(committed)
  }, [])

  const refreshExpiredOrders = useCallback(() => {
    const result = expirePendingPaymentOrders(stateRef.current)
    if (result.changed) commit(result.state)
  }, [commit])

  useEffect(() => {
    const timer = window.setInterval(refreshExpiredOrders, 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshExpiredOrders()
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'ebike.state.v1') {
        const loaded = loadAppState()
        stateRef.current = loaded
        setState(loaded)
      }
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('storage', onStorage)

    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('storage', onStorage)
    }
  }, [refreshExpiredOrders])

  const currentUser = useMemo(
    () => state.users.find((user) => user.id === state.sessionUserId) ?? null,
    [state.users, state.sessionUserId],
  )

  const login = useCallback(
    async (phone: string, password: string): Promise<ActionResult> => {
      const normalized = normalizePhone(phone)
      const user = stateRef.current.users.find(
        (item) => item.phone === normalized,
      )

      if (!user) return { ok: false, message: '该手机号尚未注册。' }

      try {
        const passwordHash = await hashPassword(password, user.passwordSalt)
        if (passwordHash !== user.passwordHash) {
          return { ok: false, message: '密码不正确，请重新输入。' }
        }

        commit({ ...stateRef.current, sessionUserId: user.id })
        return { ok: true }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit],
  )

  const register = useCallback(
    async (input: RegisterInput): Promise<ActionResult> => {
      const name = input.name.trim()
      const phone = normalizePhone(input.phone)

      if (name.length < 2 || name.length > 20) {
        return { ok: false, message: '姓名需为 2–20 个字符。' }
      }
      if (!isValidPhone(phone)) {
        return { ok: false, message: '请输入正确的 11 位手机号。' }
      }
      if (!isValidPassword(input.password)) {
        return { ok: false, message: '密码需为 8–20 位，且包含字母和数字。' }
      }
      if (stateRef.current.users.some((user) => user.phone === phone)) {
        return { ok: false, message: '该手机号已注册，请直接登录。' }
      }

      try {
        const salt = createPasswordSalt()
        const passwordHash = await hashPassword(input.password, salt)
        const timestamp = new Date().toISOString()
        const user: User = {
          id: createId('user'),
          name,
          phone,
          passwordHash,
          passwordSalt: salt,
          createdAt: timestamp,
        }

        const grantIds = ['coupon-new-30', 'coupon-week-10']
        const newCoupons: UserCoupon[] = grantIds.flatMap((couponId) => {
          const coupon = stateRef.current.coupons.find(
            (item) => item.id === couponId,
          )
          if (!coupon) return []
          return [
            {
              id: createId('user-coupon'),
              userId: user.id,
              couponId,
              status: 'AVAILABLE',
              claimedAt: timestamp,
            },
          ]
        })

        commit({
          ...stateRef.current,
          users: [...stateRef.current.users, user],
          userCoupons: [...stateRef.current.userCoupons, ...newCoupons],
          sessionUserId: user.id,
        })

        return { ok: true }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit],
  )

  const logout = useCallback(() => {
    commit({ ...stateRef.current, sessionUserId: null })
  }, [commit])

  const updateProfile = useCallback(
    (input: { name: string; email?: string }): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      const name = input.name.trim()
      if (name.length < 2 || name.length > 20) {
        return { ok: false, message: '姓名需为 2–20 个字符。' }
      }
      if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
        return { ok: false, message: '邮箱格式不正确。' }
      }

      commit({
        ...stateRef.current,
        users: stateRef.current.users.map((item) =>
          item.id === user.id
            ? { ...item, name, email: input.email?.trim() || undefined }
            : item,
        ),
      })
      return { ok: true }
    },
    [commit, currentUser],
  )

  const toggleFavorite = useCallback(
    (bikeId: string): ToggleFavoriteResult => {
      const user = stateRef.current.users.find(
        (item) => item.id === stateRef.current.sessionUserId,
      )
      if (!user) return 'auth-required'

      const current = stateRef.current
      const existing = current.favorites.find(
        (favorite) =>
          favorite.userId === user.id && favorite.bikeId === bikeId,
      )

      const favorites = existing
        ? current.favorites.filter(
            (favorite) =>
              !(
                favorite.userId === user.id && favorite.bikeId === bikeId
              ),
          )
        : [
            ...current.favorites,
            {
              userId: user.id,
              bikeId,
              createdAt: new Date().toISOString(),
            },
          ]

      commit({ ...current, favorites })
      return existing ? 'removed' : 'added'
    },
    [commit],
  )

  const isFavorite = useCallback(
    (bikeId: string) => {
      if (!currentUser) return false
      return state.favorites.some(
        (favorite) =>
          favorite.userId === currentUser.id && favorite.bikeId === bikeId,
      )
    },
    [currentUser, state.favorites],
  )

  const claimCoupon = useCallback(
    (couponId: string): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录后领取优惠券。' }
      try {
        const next = claimCouponService(
          stateRef.current,
          user.id,
          couponId,
        )
        commit(next)
        return { ok: true }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const createOrder = useCallback(
    (input: Omit<CreateOrderInput, 'userId'>): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录后提交订单。' }
      try {
        const result = createOrderService(stateRef.current, {
          ...input,
          userId: user.id,
        })
        commit(result.state)
        return { ok: true, orderId: result.order.id }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const payOrder = useCallback(
    (orderId: string): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }

      const expiry = expirePendingPaymentOrders(stateRef.current)
      if (expiry.changed) commit(expiry.state)

      try {
        const result = payOrderService(expiry.state, orderId, user.id)
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const cancelOrder = useCallback(
    (orderId: string, reason: string): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      try {
        const result = cancelOrderService(
          stateRef.current,
          orderId,
          user.id,
          reason,
        )
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const confirmOrder = useCallback(
    (orderId: string): ActionResult => {
      try {
        const result = confirmOrderService(stateRef.current, orderId)
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit],
  )

  const pickupOrder = useCallback(
    (orderId: string): ActionResult => {
      try {
        const result = pickupOrderService(stateRef.current, orderId)
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit],
  )

  const confirmReturnByStore = useCallback(
    (orderId: string): ActionResult => {
      try {
        const result = confirmReturnByStoreService(stateRef.current, orderId)
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit],
  )

  const returnOrder = useCallback(
    (orderId: string): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      try {
        const result = returnOrderService(
          stateRef.current,
          orderId,
          user.id,
        )
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const requestExtension = useCallback(
    (orderId: string, newEndDate: string): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      try {
        const result = requestExtensionService(
          stateRef.current,
          orderId,
          user.id,
          newEndDate,
        )
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const approveExtension = useCallback(
    (orderId: string, requestId: string): ActionResult => {
      try {
        const result = approveExtensionService(
          stateRef.current,
          orderId,
          requestId,
        )
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit],
  )

  const requestEarlyReturn = useCallback(
    (orderId: string): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      try {
        const result = requestEarlyReturnService(
          stateRef.current,
          orderId,
          user.id,
        )
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const approveEarlyReturn = useCallback(
    (orderId: string): ActionResult => {
      try {
        const result = approveEarlyReturnService(stateRef.current, orderId)
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit],
  )

  const getOrder = useCallback(
    (orderId: string) => {
      if (!currentUser) return undefined
      return getOrderForUser(state, orderId, currentUser.id)
    },
    [currentUser, state],
  )

  const getUserOrders = useCallback(() => {
    if (!currentUser) return []
    return getOrdersForUser(state, currentUser.id)
  }, [currentUser, state])

  const resetDemoData = useCallback(() => {
    commit(resetAppState())
  }, [commit])

  const value = useMemo<AppDataContextValue>(
    () => ({
      state,
      currentUser,
      refreshExpiredOrders,
      login,
      register,
      logout,
      updateProfile,
      toggleFavorite,
      isFavorite,
      claimCoupon,
      createOrder,
      payOrder,
      cancelOrder,
      confirmOrder,
      pickupOrder,
      confirmReturnByStore,
      returnOrder,
      requestExtension,
      approveExtension,
      requestEarlyReturn,
      approveEarlyReturn,
      getOrder,
      getUserOrders,
      resetDemoData,
    }),
    [
      state,
      currentUser,
      refreshExpiredOrders,
      login,
      register,
      logout,
      updateProfile,
      toggleFavorite,
      isFavorite,
      claimCoupon,
      createOrder,
      payOrder,
      cancelOrder,
      confirmOrder,
      pickupOrder,
      confirmReturnByStore,
      returnOrder,
      requestExtension,
      approveExtension,
      requestEarlyReturn,
      approveEarlyReturn,
      getOrder,
      getUserOrders,
      resetDemoData,
    ],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext)
  if (!value) {
    throw new Error('useAppData must be used within AppDataProvider')
  }
  return value
}
