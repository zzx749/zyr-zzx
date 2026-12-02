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
  Announcement,
  BikeCategory,
  BikeModel,
  Campus,
  ComplaintStatus,
  Order,
  PersistedStateV1,
  PlatformRules,
  RefundStatus,
  User,
  UserCoupon,
  WithdrawalStatus,
} from '@/domain/types'
import { createId } from '@/lib/id'
import { loadAppState, resetAppState, saveAppState, STORAGE_KEY } from '@/lib/storage'

export interface ActionResult {
  ok: boolean
  message?: string
  orderId?: string
  role?: import('@/domain/types').PortalRole
}

export type ToggleFavoriteResult = 'added' | 'removed' | 'auth-required'

interface RegisterInput {
  name: string
  phone: string
  password: string
}

interface OwnerVehicleInput {
  name: string
  brand: string
  modelCode: string
  category: BikeCategory
  description: string
  rangeKm: number
  batteryCapacity: string
  topSpeedKmh: number
  dailyCents: number
  weeklyCents: number
  monthlyCents: number
  depositCents: number
  campusId: string
}

interface AppDataContextValue {
  state: PersistedStateV1
  currentUser: User | null
  refreshExpiredOrders: () => void
  login: (phone: string, password: string) => Promise<ActionResult>
  register: (input: RegisterInput) => Promise<ActionResult>
  switchIdentity: (identity: 'TENANT' | 'OWNER') => ActionResult
  hasPermission: (permission: string) => boolean
  canAccessCampus: (campusId: string) => boolean
  submitStudentVerification: (input: { studentNo: string; campusId: string }) => ActionResult
  submitOwnerVerification: (input: { campusId: string }) => ActionResult
  reviewVerification: (userId: string, type: 'student' | 'owner', approve: boolean, reason?: string) => ActionResult
  addOwnerVehicle: (input: OwnerVehicleInput) => ActionResult
  updateOwnerVehicle: (vehicleId: string, input: Partial<OwnerVehicleInput>) => ActionResult
  submitVehicleForReview: (vehicleId: string) => ActionResult
  reviewVehicle: (vehicleId: string, approve: boolean, reason?: string) => ActionResult
  publishVehicle: (vehicleId: string) => ActionResult
  unpublishVehicle: (vehicleId: string) => ActionResult
  requestWithdrawal: (amountCents: number) => ActionResult
  reviewWithdrawal: (withdrawalId: string, status: WithdrawalStatus) => ActionResult
  submitComplaint: (input: { orderId: string; subject: string; description: string }) => ActionResult
  reviewComplaint: (complaintId: string, status: ComplaintStatus, resolution?: string) => ActionResult
  submitRefund: (input: { orderId: string; reason: string }) => ActionResult
  reviewRefund: (refundId: string, status: RefundStatus) => ActionResult
  settleSettlement: (settlementId: string) => ActionResult
  addCampus: (input: Omit<Campus, 'id' | 'createdAt'>) => ActionResult
  addOperator: (input: { name: string; phone: string; campusId: string; permissions: string[] }) => Promise<ActionResult>
  toggleCampusStatus: (campusId: string) => ActionResult
  updatePlatformRules: (rules: PlatformRules) => ActionResult
  addAnnouncement: (input: Omit<Announcement, 'id' | 'createdAt' | 'createdBy'>) => ActionResult
  markMessageRead: (messageId: string) => void
  logout: () => void
  updateProfile: (input: { name: string; email?: string }) => ActionResult
  toggleFavorite: (bikeId: string) => ToggleFavoriteResult
  isFavorite: (bikeId: string) => boolean
  claimCoupon: (couponId: string) => ActionResult
  createOrder: (input: Omit<CreateOrderInput, 'userId'>) => ActionResult
  payOrder: (orderId: string) => ActionResult
  cancelOrder: (orderId: string, reason: string) => ActionResult
  ownerRejectOrder: (orderId: string, reason: string) => ActionResult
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

function addAudit(
  state: PersistedStateV1,
  actor: User,
  action: string,
  targetType: string,
  targetId: string,
  detail: string,
): PersistedStateV1 {
  return {
    ...state,
    auditLogs: [
      {
        id: createId('audit'),
        actorId: actor.id,
        actorName: actor.name,
        action,
        targetType,
        targetId,
        detail,
        campusId: actor.campusId,
        createdAt: new Date().toISOString(),
      },
      ...state.auditLogs,
    ],
  }
}

function addMessage(
  state: PersistedStateV1,
  userId: string,
  title: string,
  content: string,
  type: 'ORDER' | 'PAYMENT' | 'PICKUP' | 'RETURN' | 'REFUND' | 'SYSTEM' | 'OWNER',
  link?: string,
): PersistedStateV1 {
  return {
    ...state,
    messages: [
      {
        id: createId('message'),
        userId,
        title,
        content,
        type,
        read: false,
        createdAt: new Date().toISOString(),
        link,
      },
      ...state.messages,
    ],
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
      if (event.key === STORAGE_KEY) {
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
        return { ok: true, role: user.roles[0] }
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
          roles: ['TENANT'],
          activeIdentity: 'TENANT',
          campusId: 'campus-main',
          studentVerification: { status: 'UNSUBMITTED' },
          ownerVerification: { status: 'UNSUBMITTED' },
          status: 'ACTIVE',
          permissions: [],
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

  const switchIdentity = useCallback(
    (identity: 'TENANT' | 'OWNER'): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      if (identity === 'OWNER' && !user.roles.includes('OWNER')) {
        return { ok: false, message: '请先完成车主认证。' }
      }
      commit({
        ...stateRef.current,
        users: stateRef.current.users.map((item) =>
          item.id === user.id ? { ...item, activeIdentity: identity } : item,
        ),
      })
      return { ok: true }
    },
    [commit, currentUser],
  )


  const hasPermission = useCallback(
    (permission: string): boolean => {
      if (!currentUser) return false
      if (currentUser.roles.includes('ADMIN')) return true
      return currentUser.permissions.includes('*') || currentUser.permissions.includes(permission)
    },
    [currentUser],
  )

  const canAccessCampus = useCallback(
    (campusId: string): boolean => {
      if (!currentUser) return false
      if (currentUser.roles.includes('ADMIN')) return true
      return currentUser.campusId === campusId
    },
    [currentUser],
  )

  const canHandleOrder = useCallback(
    (
      order: Order,
      modes: Array<'tenant' | 'owner' | 'staff'>,
    ): boolean => {
      if (!currentUser) return false
      if (currentUser.roles.includes('ADMIN')) return true
      if (modes.includes('tenant') && order.userId === currentUser.id) return true
      if (modes.includes('owner') && order.ownerId === currentUser.id) return true
      if (
        modes.includes('staff') &&
        currentUser.roles.includes('OPERATOR') &&
        hasPermission('orders') &&
        canAccessCampus(order.campusId)
      ) {
        return true
      }
      return false
    },
    [canAccessCampus, currentUser, hasPermission],
  )

  const submitStudentVerification = useCallback(
    (input: { studentNo: string; campusId: string }): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      if (!input.studentNo.trim() || !input.campusId) {
        return { ok: false, message: '请填写学号和所属校园。' }
      }
      const next = {
        ...stateRef.current,
        users: stateRef.current.users.map((item) =>
          item.id === user.id
            ? {
                ...item,
                campusId: input.campusId,
                studentVerification: {
                  status: 'PENDING' as const,
                  studentNo: input.studentNo.trim(),
                  campusId: input.campusId,
                  submittedAt: new Date().toISOString(),
                },
              }
            : item,
        ),
      }
      commit(
        addMessage(
          next,
          user.id,
          '学生认证已提交',
          '运营人员会在 1 个工作日内审核你的学生身份。',
          'SYSTEM',
          '/verification',
        ),
      )
      return { ok: true }
    },
    [commit, currentUser],
  )

  const submitOwnerVerification = useCallback(
    (input: { campusId: string }): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      const next = {
        ...stateRef.current,
        users: stateRef.current.users.map((item) =>
          item.id === user.id
            ? {
                ...item,
                ownerVerification: {
                  status: 'PENDING' as const,
                  campusId: input.campusId,
                  submittedAt: new Date().toISOString(),
                },
              }
            : item,
        ),
      }
      commit(
        addMessage(
          next,
          user.id,
          '车主认证已提交',
          '运营人员审核通过后，你就可以切换车主身份发布车辆。',
          'OWNER',
          '/verification',
        ),
      )
      return { ok: true }
    },
    [commit, currentUser],
  )

  const reviewVerification = useCallback(
    (userId: string, type: 'student' | 'owner', approve: boolean, reason?: string): ActionResult => {
      const actor = currentUser
      if (!actor) return { ok: false, message: '请先登录。' }
      if (!hasPermission('users') && !actor.roles.includes('ADMIN')) {
        return { ok: false, message: '没有用户审核权限。' }
      }
      const target = stateRef.current.users.find((item) => item.id === userId)
      if (!target) return { ok: false, message: '用户不存在。' }
      if (!actor.roles.includes('ADMIN') && target.campusId !== actor.campusId) {
        return { ok: false, message: '不能审核其他校园的用户。' }
      }
      const record = {
        ...(type === 'student' ? target.studentVerification : target.ownerVerification),
        status: approve ? ('APPROVED' as const) : ('REJECTED' as const),
        reviewedAt: new Date().toISOString(),
        reason: approve ? undefined : reason || '资料不完整',
      }
      let next: PersistedStateV1 = {
        ...stateRef.current,
        users: stateRef.current.users.map((item) =>
          item.id === userId
            ? {
                ...item,
                ...(type === 'student'
                  ? { studentVerification: record }
                  : {
                      ownerVerification: record,
                      roles: approve && !item.roles.includes('OWNER')
                        ? [...item.roles, 'OWNER' as const]
                        : item.roles,
                    }),
              }
            : item,
        ),
      }
      next = addMessage(
        next,
        userId,
        type === 'student' ? '学生认证审核结果' : '车主认证审核结果',
        approve ? '认证已通过。' : '认证被驳回：' + record.reason,
        type === 'student' ? 'SYSTEM' : 'OWNER',
        '/verification',
      )
      next = addAudit(
        next,
        actor,
        type === 'student' ? '审核学生认证' : '审核车主认证',
        'user',
        userId,
        approve ? '审核通过' : '审核驳回：' + record.reason,
      )
      commit(next)
      return { ok: true }
    },
    [commit, currentUser, hasPermission],
  )

  const addOwnerVehicle = useCallback(
    (input: OwnerVehicleInput): ActionResult => {
      const owner = currentUser
      if (!owner) return { ok: false, message: '请先登录。' }
      if (!owner.roles.includes('OWNER')) {
        return { ok: false, message: '请先完成车主认证。' }
      }
      const store = stateRef.current.stores.find((item) => item.campusId === input.campusId)
      if (!store) return { ok: false, message: '该校园暂未配置取车点。' }
      const vehicleId = createId('bike')
      const bike: BikeModel = {
        id: vehicleId,
        name: input.name.trim(),
        brand: input.brand.trim() || '个人车主',
        modelCode: input.modelCode.trim(),
        category: input.category,
        coverImage: '/images/bike-placeholder.svg',
        images: ['/images/bike-placeholder.svg'],
        description: input.description.trim(),
        rangeKm: input.rangeKm,
        batteryCapacity: input.batteryCapacity,
        topSpeedKmh: input.topSpeedKmh,
        pricing: {
          dailyCents: input.dailyCents,
          weeklyCents: input.weeklyCents,
          monthlyCents: input.monthlyCents,
          depositCents: input.depositCents,
          insuranceDailyCents: 500,
        },
        specs: {
          motorW: 400,
          weightKg: 23,
          maxLoadKg: 120,
          brake: '前后碟刹',
          tire: '26 英寸城市胎',
          display: 'LCD 仪表',
          connectivity: '蓝牙 App',
          ipRating: 'IPX4',
        },
        highlights: [String(input.rangeKm) + 'km 续航', '校园内取还', '车主直租'],
        colors: ['暖白'],
        rating: 5,
        reviewCount: 0,
        status: 'ACTIVE',
        sortOrder: stateRef.current.bikes.length + 1,
        ownerId: owner.id,
        campusId: input.campusId,
        listingStatus: 'DRAFT',
        minRentalDays: 1,
        maxRentalDays: 90,
      }
      let next: PersistedStateV1 = {
        ...stateRef.current,
        bikes: [bike, ...stateRef.current.bikes],
        units: [
          ...stateRef.current.units,
          {
            id: createId('unit'),
            modelId: bike.id,
            storeId: store.id,
            plateNo: '校园·' + String(stateRef.current.units.length + 1).padStart(4, '0'),
            status: 'AVAILABLE',
            dispatchStatus: 'NONE',
          },
        ],
      }
      next = addAudit(next, owner, '添加车辆', 'vehicle', bike.id, '创建车主车辆草稿')
      commit(next)
      return { ok: true }
    },
    [commit, currentUser],
  )

  const updateOwnerVehicle = useCallback(
    (vehicleId: string, input: Partial<OwnerVehicleInput>): ActionResult => {
      const owner = currentUser
      if (!owner) return { ok: false, message: '请先登录。' }
      const vehicle = stateRef.current.bikes.find((item) => item.id === vehicleId)
      if (!vehicle || vehicle.ownerId !== owner.id) {
        return { ok: false, message: '只能编辑自己的车辆。' }
      }
      commit({
        ...stateRef.current,
        bikes: stateRef.current.bikes.map((item) =>
          item.id === vehicleId
            ? {
                ...item,
                ...(input.name !== undefined && { name: input.name }),
                ...(input.brand !== undefined && { brand: input.brand }),
                ...(input.modelCode !== undefined && { modelCode: input.modelCode }),
                ...(input.category !== undefined && { category: input.category }),
                ...(input.description !== undefined && { description: input.description }),
                ...(input.rangeKm !== undefined && { rangeKm: input.rangeKm }),
                ...(input.batteryCapacity !== undefined && { batteryCapacity: input.batteryCapacity }),
                ...(input.topSpeedKmh !== undefined && { topSpeedKmh: input.topSpeedKmh }),
                ...(input.campusId !== undefined && { campusId: input.campusId }),
                pricing: {
                  ...item.pricing,
                  ...(input.dailyCents !== undefined && { dailyCents: input.dailyCents }),
                  ...(input.weeklyCents !== undefined && { weeklyCents: input.weeklyCents }),
                  ...(input.monthlyCents !== undefined && { monthlyCents: input.monthlyCents }),
                  ...(input.depositCents !== undefined && { depositCents: input.depositCents }),
                },
              }
            : item,
        ),
      })
      return { ok: true }
    },
    [commit, currentUser],
  )

  const submitVehicleForReview = useCallback(
    (vehicleId: string): ActionResult => {
      const owner = currentUser
      if (!owner) return { ok: false, message: '请先登录。' }
      const vehicle = stateRef.current.bikes.find((item) => item.id === vehicleId)
      if (!vehicle || vehicle.ownerId !== owner.id) {
        return { ok: false, message: '只能提交自己的车辆。' }
      }
      const next = {
        ...stateRef.current,
        bikes: stateRef.current.bikes.map((item) =>
          item.id === vehicleId
            ? { ...item, listingStatus: 'PENDING_REVIEW' as const, reviewNote: undefined }
            : item,
        ),
      }
      commit(addAudit(next, owner, '提交车辆审核', 'vehicle', vehicleId, '车主提交车辆资料'))
      return { ok: true }
    },
    [commit, currentUser],
  )

  const reviewVehicle = useCallback(
    (vehicleId: string, approve: boolean, reason?: string): ActionResult => {
      const actor = currentUser
      if (!actor) return { ok: false, message: '请先登录。' }
      if (!hasPermission('vehicles') && !actor.roles.includes('ADMIN')) {
        return { ok: false, message: '没有车辆审核权限。' }
      }
      const vehicle = stateRef.current.bikes.find((item) => item.id === vehicleId)
      if (!vehicle) return { ok: false, message: '车辆不存在。' }
      if (!actor.roles.includes('ADMIN') && vehicle.campusId !== actor.campusId) {
        return { ok: false, message: '不能审核其他校园的车辆。' }
      }
      const next = {
        ...stateRef.current,
        bikes: stateRef.current.bikes.map((item) =>
          item.id === vehicleId
            ? {
                ...item,
                listingStatus: approve ? ('PUBLISHED' as const) : ('REJECTED' as const),
                reviewNote: approve ? undefined : reason || '资料不完整',
                publishedAt: approve ? new Date().toISOString() : item.publishedAt,
              }
            : item,
        ),
      }
      commit(
        addAudit(
          next,
          actor,
          '审核车辆',
          'vehicle',
          vehicleId,
          approve ? '车辆审核通过并上架' : '车辆审核驳回：' + (reason || '资料不完整'),
        ),
      )
      return { ok: true }
    },
    [commit, currentUser, hasPermission],
  )

  const publishVehicle = useCallback(
    (vehicleId: string): ActionResult => {
      const owner = currentUser
      if (!owner) return { ok: false, message: '请先登录。' }
      const vehicle = stateRef.current.bikes.find((item) => item.id === vehicleId)
      if (!vehicle || vehicle.ownerId !== owner.id) {
        return { ok: false, message: '只能管理自己的车辆。' }
      }
      if (vehicle.listingStatus === 'DRAFT' || vehicle.listingStatus === 'PENDING_REVIEW') {
        return { ok: false, message: '车辆审核通过后才能发布。' }
      }
      commit({
        ...stateRef.current,
        bikes: stateRef.current.bikes.map((item) =>
          item.id === vehicleId ? { ...item, listingStatus: 'PUBLISHED' } : item,
        ),
      })
      return { ok: true }
    },
    [commit, currentUser],
  )

  const unpublishVehicle = useCallback(
    (vehicleId: string): ActionResult => {
      const owner = currentUser
      if (!owner) return { ok: false, message: '请先登录。' }
      const vehicle = stateRef.current.bikes.find((item) => item.id === vehicleId)
      if (!vehicle || vehicle.ownerId !== owner.id) {
        return { ok: false, message: '只能管理自己的车辆。' }
      }
      commit({
        ...stateRef.current,
        bikes: stateRef.current.bikes.map((item) =>
          item.id === vehicleId ? { ...item, listingStatus: 'UNPUBLISHED' } : item,
        ),
      })
      return { ok: true }
    },
    [commit, currentUser],
  )

  const requestWithdrawal = useCallback(
    (amountCents: number): ActionResult => {
      const owner = currentUser
      if (!owner) return { ok: false, message: '请先登录。' }
      if (!owner.roles.includes('OWNER')) return { ok: false, message: '请先完成车主认证。' }
      if (amountCents <= 0) return { ok: false, message: '提现金额必须大于 0。' }
      const next = {
        ...stateRef.current,
        withdrawals: [
          {
            id: createId('withdrawal'),
            ownerId: owner.id,
            campusId: owner.campusId ?? 'campus-main',
            amountCents,
            status: 'PENDING' as const,
            requestedAt: new Date().toISOString(),
          },
          ...stateRef.current.withdrawals,
        ],
      }
      commit(addAudit(next, owner, '申请提现', 'withdrawal', owner.id, '申请提现 ' + amountCents / 100 + ' 元'))
      return { ok: true }
    },
    [commit, currentUser],
  )

  const reviewWithdrawal = useCallback(
    (withdrawalId: string, status: WithdrawalStatus): ActionResult => {
      const actor = currentUser
      if (!actor) return { ok: false, message: '请先登录。' }
      if (!hasPermission('refunds') && !actor.roles.includes('ADMIN')) {
        return { ok: false, message: '没有财务处理权限。' }
      }
      const withdrawal = stateRef.current.withdrawals.find((item) => item.id === withdrawalId)
      if (!withdrawal) return { ok: false, message: '提现记录不存在。' }
      if (!actor.roles.includes('ADMIN') && withdrawal.campusId !== actor.campusId) {
        return { ok: false, message: '不能处理其他校园的提现。' }
      }
      const next = {
        ...stateRef.current,
        withdrawals: stateRef.current.withdrawals.map((item) =>
          item.id === withdrawalId
            ? { ...item, status, processedAt: new Date().toISOString() }
            : item,
        ),
      }
      commit(addAudit(next, actor, '处理提现', 'withdrawal', withdrawalId, '状态：' + status))
      return { ok: true }
    },
    [commit, currentUser, hasPermission],
  )

  const submitComplaint = useCallback(
    (input: { orderId: string; subject: string; description: string }): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      const order = stateRef.current.orders.find((item) => item.id === input.orderId)
      if (!order || order.userId !== user.id) {
        return { ok: false, message: '只能投诉自己的订单。' }
      }
      const next = {
        ...stateRef.current,
        complaints: [
          {
            id: createId('complaint'),
            orderId: input.orderId,
            userId: user.id,
            ownerId: order.ownerId,
            campusId: order.campusId,
            subject: input.subject.trim(),
            description: input.description.trim(),
            evidence: [],
            status: 'PENDING' as const,
            createdAt: new Date().toISOString(),
          },
          ...stateRef.current.complaints,
        ],
      }
      commit(addMessage(next, user.id, '投诉已提交', '运营人员会尽快处理。', 'SYSTEM', '/account/orders'))
      return { ok: true }
    },
    [commit, currentUser],
  )

  const reviewComplaint = useCallback(
    (complaintId: string, status: ComplaintStatus, resolution?: string): ActionResult => {
      const actor = currentUser
      if (!actor) return { ok: false, message: '请先登录。' }
      if (!hasPermission('complaints') && !actor.roles.includes('ADMIN')) {
        return { ok: false, message: '没有投诉处理权限。' }
      }
      const complaint = stateRef.current.complaints.find((item) => item.id === complaintId)
      if (!complaint) return { ok: false, message: '投诉不存在。' }
      if (!actor.roles.includes('ADMIN') && complaint.campusId !== actor.campusId) {
        return { ok: false, message: '不能处理其他校园的投诉。' }
      }
      const next = {
        ...stateRef.current,
        complaints: stateRef.current.complaints.map((item) =>
          item.id === complaintId
            ? {
                ...item,
                status,
                resolution: resolution || item.resolution,
                resolvedAt: status === 'RESOLVED' || status === 'REJECTED' ? new Date().toISOString() : item.resolvedAt,
              }
            : item,
        ),
      }
      commit(addAudit(next, actor, '处理投诉', 'complaint', complaintId, resolution || status))
      return { ok: true }
    },
    [commit, currentUser, hasPermission],
  )

  const submitRefund = useCallback(
    (input: { orderId: string; reason: string }): ActionResult => {
      const user = currentUser
      if (!user) return { ok: false, message: '请先登录。' }
      const order = stateRef.current.orders.find((item) => item.id === input.orderId)
      if (!order || order.userId !== user.id) {
        return { ok: false, message: '只能为自己的订单申请退款。' }
      }
      const next = {
        ...stateRef.current,
        refunds: [
          {
            id: createId('refund'),
            orderId: order.id,
            userId: user.id,
            campusId: order.campusId,
            amountCents: order.payment.amountPaidCents,
            reason: input.reason.trim(),
            status: 'PENDING' as const,
            createdAt: new Date().toISOString(),
          },
          ...stateRef.current.refunds,
        ],
      }
      commit(addMessage(next, user.id, '退款申请已提交', '运营人员会审核你的退款申请。', 'REFUND', '/account/orders'))
      return { ok: true }
    },
    [commit, currentUser],
  )

  const reviewRefund = useCallback(
    (refundId: string, status: RefundStatus): ActionResult => {
      const actor = currentUser
      if (!actor) return { ok: false, message: '请先登录。' }
      if (!hasPermission('refunds') && !actor.roles.includes('ADMIN')) {
        return { ok: false, message: '没有退款处理权限。' }
      }
      const refund = stateRef.current.refunds.find((item) => item.id === refundId)
      if (!refund) return { ok: false, message: '退款记录不存在。' }
      if (!actor.roles.includes('ADMIN') && refund.campusId !== actor.campusId) {
        return { ok: false, message: '不能处理其他校园的退款。' }
      }
      const next = {
        ...stateRef.current,
        refunds: stateRef.current.refunds.map((item) =>
          item.id === refundId
            ? { ...item, status, processedAt: new Date().toISOString() }
            : item,
        ),
      }
      commit(addAudit(next, actor, '处理退款', 'refund', refundId, status))
      return { ok: true }
    },
    [commit, currentUser, hasPermission],
  )

  const settleSettlement = useCallback(
    (settlementId: string): ActionResult => {
      const actor = currentUser
      if (!actor) return { ok: false, message: '请先登录。' }
      if (!hasPermission('settlements') && !actor.roles.includes('ADMIN')) {
        return { ok: false, message: '没有结算处理权限。' }
      }
      const settlement = stateRef.current.settlements.find((item) => item.id === settlementId)
      if (!settlement) return { ok: false, message: '结算记录不存在。' }
      if (!actor.roles.includes('ADMIN') && settlement.campusId !== actor.campusId) {
        return { ok: false, message: '不能处理其他校园的结算。' }
      }
      const next = {
        ...stateRef.current,
        settlements: stateRef.current.settlements.map((item) =>
          item.id === settlementId
            ? { ...item, status: 'SETTLED' as const, settledAt: new Date().toISOString() }
            : item,
        ),
      }
      commit(addAudit(next, actor, '完成结算', 'settlement', settlementId, '结算完成'))
      return { ok: true }
    },
    [commit, currentUser, hasPermission],
  )

  const addCampus = useCallback(
    (input: Omit<Campus, 'id' | 'createdAt'>): ActionResult => {
      const actor = currentUser
      if (!actor?.roles.includes('ADMIN')) return { ok: false, message: '仅超级管理员可以添加校园。' }
      const next = {
        ...stateRef.current,
        campuses: [
          ...stateRef.current.campuses,
          { ...input, id: createId('campus'), createdAt: new Date().toISOString() },
        ],
      }
      commit(addAudit(next, actor, '添加校园', 'campus', input.name, input.name))
      return { ok: true }
    },
    [commit, currentUser],
  )

  const addOperator = useCallback(
    async (input: { name: string; phone: string; campusId: string; permissions: string[] }): Promise<ActionResult> => {
      const actor = currentUser
      if (!actor?.roles.includes('ADMIN')) return { ok: false, message: '仅超级管理员可以添加运营人员。' }
      const phone = normalizePhone(input.phone)
      if (!isValidPhone(phone)) return { ok: false, message: '请输入正确的手机号。' }
      if (stateRef.current.users.some((user) => user.phone === phone)) {
        return { ok: false, message: '该手机号已存在。' }
      }
      try {
        const salt = createPasswordSalt()
        const passwordHash = await hashPassword('operator123', salt)
        const operator: User = {
          id: createId('user'),
          name: input.name.trim(),
          phone,
          passwordHash,
          passwordSalt: salt,
          createdAt: new Date().toISOString(),
          roles: ['OPERATOR'],
          activeIdentity: 'TENANT',
          campusId: input.campusId,
          studentVerification: { status: 'APPROVED', campusId: input.campusId },
          ownerVerification: { status: 'UNSUBMITTED' },
          status: 'ACTIVE',
          permissions: input.permissions,
        }
        const next = addAudit(
          { ...stateRef.current, users: [...stateRef.current.users, operator] },
          actor,
          '添加运营人员',
          'user',
          operator.id,
          input.name + ' / ' + input.campusId,
        )
        commit(next)
        return { ok: true }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [commit, currentUser],
  )

  const toggleCampusStatus = useCallback(
    (campusId: string): ActionResult => {
      const actor = currentUser
      if (!actor?.roles.includes('ADMIN')) return { ok: false, message: '仅超级管理员可以管理校园。' }
      const campus = stateRef.current.campuses.find((item) => item.id === campusId)
      if (!campus) return { ok: false, message: '校园不存在。' }
      const next = {
        ...stateRef.current,
        campuses: stateRef.current.campuses.map((item) =>
          item.id === campusId
            ? { ...item, status: item.status === 'ACTIVE' ? ('DISABLED' as const) : ('ACTIVE' as const) }
            : item,
        ),
      }
      commit(addAudit(next, actor, '切换校园状态', 'campus', campusId, campus.status))
      return { ok: true }
    },
    [commit, currentUser],
  )

  const updatePlatformRules = useCallback(
    (rules: PlatformRules): ActionResult => {
      const actor = currentUser
      if (!actor?.roles.includes('ADMIN')) return { ok: false, message: '仅超级管理员可以修改平台规则。' }
      commit(addAudit({ ...stateRef.current, platformRules: rules }, actor, '更新平台规则', 'rules', 'platform', '修改平台规则'))
      return { ok: true }
    },
    [commit, currentUser],
  )

  const addAnnouncement = useCallback(
    (input: Omit<Announcement, 'id' | 'createdAt' | 'createdBy'>): ActionResult => {
      const actor = currentUser
      if (!actor) return { ok: false, message: '请先登录。' }
      if (!actor.roles.includes('ADMIN') && !hasPermission('announcements')) {
        return { ok: false, message: '没有消息发布权限。' }
      }
      if (!actor.roles.includes('ADMIN') && !actor.campusId) {
        return { ok: false, message: '当前账号未绑定校园。' }
      }
      const next = {
        ...stateRef.current,
        announcements: [
          {
            ...input,
            campusId: actor.roles.includes('ADMIN') ? input.campusId : actor.campusId,
            id: createId('announcement'),
            createdAt: new Date().toISOString(),
            createdBy: actor.id,
          },
          ...stateRef.current.announcements,
        ],
      }
      commit(addAudit(next, actor, '发布公告', 'announcement', input.title, input.title))
      return { ok: true }
    },
    [commit, currentUser, hasPermission],
  )

  const markMessageRead = useCallback(
    (messageId: string) => {
      const user = currentUser
      if (!user) return
      const message = stateRef.current.messages.find((item) => item.id === messageId)
      if (!message || message.userId !== user.id) return
      commit({
        ...stateRef.current,
        messages: stateRef.current.messages.map((item) =>
          item.id === messageId ? { ...item, read: true } : item,
        ),
      })
    },
    [commit, currentUser],
  )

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
        const next = addMessage(
          result.state,
          user.id,
          '订单已创建',
          '请在订单详情中完成支付，或等待车主确认。',
          'ORDER',
          '/account/orders/' + result.order.id,
        )
        commit(next)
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
        commit(addMessage(result.state, user.id, '支付成功', '订单已进入待车主确认/待取车流程。', 'PAYMENT', '/account/orders/' + orderId))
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

  const ownerRejectOrder = useCallback(
    (orderId: string, reason: string): ActionResult => {
      const owner = currentUser
      if (!owner) return { ok: false, message: '请先登录。' }
      const order = stateRef.current.orders.find((item) => item.id === orderId)
      if (!order || order.ownerId !== owner.id) {
        return { ok: false, message: '只能处理自己车辆的订单。' }
      }
      try {
        const result = cancelOrderService(
          stateRef.current,
          order.id,
          order.userId,
          reason || '车主拒绝租赁申请',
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
      const order = stateRef.current.orders.find((item) => item.id === orderId)
      if (!order) return { ok: false, message: '订单不存在。' }
      if (!canHandleOrder(order, ['owner', 'staff'])) {
        return { ok: false, message: '无权确认该订单。' }
      }
      try {
        const result = confirmOrderService(stateRef.current, orderId)
        const nextOrder = result.order
        commit(addMessage(result.state, nextOrder.userId, '车主已确认订单', '请按预约时间取车。', 'ORDER', '/account/orders/' + orderId))
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [canHandleOrder, commit],
  )

  const pickupOrder = useCallback(
    (orderId: string): ActionResult => {
      const order = stateRef.current.orders.find((item) => item.id === orderId)
      if (!order) return { ok: false, message: '订单不存在。' }
      if (!canHandleOrder(order, ['tenant', 'owner', 'staff'])) {
        return { ok: false, message: '无权确认该订单取车。' }
      }
      try {
        const result = pickupOrderService(stateRef.current, orderId)
        const nextOrder = result.order
        commit(addMessage(result.state, nextOrder.userId, '已确认取车', '祝你骑行愉快。', 'PICKUP', '/account/orders/' + orderId))
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [canHandleOrder, commit],
  )

  const confirmReturnByStore = useCallback(
    (orderId: string): ActionResult => {
      const order = stateRef.current.orders.find((item) => item.id === orderId)
      if (!order) return { ok: false, message: '订单不存在。' }
      if (!canHandleOrder(order, ['owner', 'staff'])) {
        return { ok: false, message: '无权确认该订单还车。' }
      }
      try {
        const result = confirmReturnByStoreService(stateRef.current, orderId)
        const nextOrder = result.order
        commit(addMessage(result.state, nextOrder.userId, '还车已确认', '订单已完成，押金已模拟退还。', 'RETURN', '/account/orders/' + orderId))
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [canHandleOrder, commit],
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
      const order = stateRef.current.orders.find((item) => item.id === orderId)
      if (!order) return { ok: false, message: '订单不存在。' }
      if (!canHandleOrder(order, ['owner', 'staff'])) {
        return { ok: false, message: '无权审核该续租申请。' }
      }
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
    [canHandleOrder, commit],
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
      const order = stateRef.current.orders.find((item) => item.id === orderId)
      if (!order) return { ok: false, message: '订单不存在。' }
      if (!canHandleOrder(order, ['owner', 'staff'])) {
        return { ok: false, message: '无权确认该还车申请。' }
      }
      try {
        const result = approveEarlyReturnService(stateRef.current, orderId)
        commit(result.state)
        return { ok: true, orderId }
      } catch (error) {
        return toErrorResult(error)
      }
    },
    [canHandleOrder, commit],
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
      switchIdentity,
      hasPermission,
      canAccessCampus,
      submitStudentVerification,
      submitOwnerVerification,
      reviewVerification,
      addOwnerVehicle,
      updateOwnerVehicle,
      submitVehicleForReview,
      reviewVehicle,
      publishVehicle,
      unpublishVehicle,
      requestWithdrawal,
      reviewWithdrawal,
      submitComplaint,
      reviewComplaint,
      submitRefund,
      reviewRefund,
      settleSettlement,
      addCampus,
      addOperator,
      toggleCampusStatus,
      updatePlatformRules,
      addAnnouncement,
      markMessageRead,
      logout,
      updateProfile,
      toggleFavorite,
      isFavorite,
      claimCoupon,
      createOrder,
      payOrder,
      cancelOrder,
      ownerRejectOrder,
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
      switchIdentity,
      logout,
      updateProfile,
      toggleFavorite,
      isFavorite,
      claimCoupon,
      createOrder,
      payOrder,
      cancelOrder,
      ownerRejectOrder,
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
