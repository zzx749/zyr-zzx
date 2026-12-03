export type MoneyCents = number
export type DateString = string
export type ISODateTime = string

export type BikeCategory = 'CITY' | 'FOLDING' | 'LONG_RANGE' | 'RETRO'
export type BikeStatus = 'ACTIVE' | 'INACTIVE'
export type UnitStatus = 'AVAILABLE' | 'MAINTENANCE' | 'RETIRED'

export type PortalRole = 'TENANT' | 'OWNER' | 'OPERATOR' | 'ADMIN'
export type Identity = 'TENANT' | 'OWNER'

/** 租赁套餐。HALF_DAY 与 DAY 均为连续 24 小时，但价格与套餐身份独立。 */
export type RentalPlan = 'HOUR' | 'HALF_DAY' | 'DAY' | 'WEEK' | 'MONTH'
export type VerificationStatus = 'UNSUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
export type VehicleListingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'UNPUBLISHED'
  | 'SUSPENDED'

export type OrderStatus =
  /** 新流程：租客已提交预约，等待车主接受。 */
  | 'PENDING_OWNER_ACCEPTANCE'
  /** 新流程：车主已接受，等待租客支付；旧流程也使用该状态名。 */
  | 'PENDING_PAYMENT'
  /** 历史兼容：旧流程已支付，等待车主确认。 */
  | 'PENDING_CONFIRMATION'
  /** 新流程：车主拒绝预约。 */
  | 'REJECTED'
  /** 新流程：接受后未在支付期限内支付。 */
  | 'PAYMENT_EXPIRED'
  | 'AWAITING_PICKUP'
  | 'IN_USE'
  | 'RETURN_REQUESTED'
  | 'COMPLETED'
  | 'CANCELLED'

export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED'
export type DepositStatus = 'PENDING' | 'PAID' | 'REFUNDED'
export type CouponType = 'FIXED' | 'PERCENT_OFF'
export type UserCouponStatus = 'AVAILABLE' | 'LOCKED' | 'USED' | 'EXPIRED'
export type ExtensionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
export type EarlyReturnStatus = 'PENDING' | 'APPROVED' | 'CANCELLED'

export interface CategoryMeta {
  key: BikeCategory
  label: string
  description: string
}

export interface BikeSpecs {
  motorW: number
  weightKg: number
  maxLoadKg: number
  brake: string
  tire: string
  display: string
  connectivity: string
  ipRating: string
}

export interface BikePricing {
  hourlyCents?: MoneyCents
  halfDayCents?: MoneyCents
  dailyCents: MoneyCents
  weeklyCents: MoneyCents
  monthlyCents: MoneyCents
  depositCents: MoneyCents
  insuranceDailyCents: MoneyCents
}

export interface BikeModel {
  id: string
  name: string
  brand: string
  modelCode: string
  category: BikeCategory
  coverImage: string
  images: string[]
  description: string
  rangeKm: number
  batteryCapacity: string
  topSpeedKmh: number
  pricing: BikePricing
  specs: BikeSpecs
  highlights: string[]
  colors: string[]
  rating: number
  reviewCount: number
  status: BikeStatus
  sortOrder: number
  ownerId: string
  campusId: string
  listingStatus: VehicleListingStatus
  reviewNote?: string
  minRentalDays: number
  maxRentalDays: number
  /** 车主设置的可租日期范围，留空表示不限。 */
  availableFrom?: DateString
  availableTo?: DateString
  publishedAt?: ISODateTime
}

export interface Store {
  id: string
  name: string
  district: string
  address: string
  hours: string
  phone: string
  status: 'OPEN' | 'CLOSED'
  pickupEnabled: boolean
  returnEnabled: boolean
  campusId: string
}

export interface Campus {
  id: string
  name: string
  shortName: string
  city: string
  address: string
  status: 'ACTIVE' | 'DISABLED'
  commissionRate: number
  createdAt: ISODateTime
}

export interface VerificationRecord {
  status: VerificationStatus
  studentNo?: string
  campusId?: string
  submittedAt?: ISODateTime
  reviewedAt?: ISODateTime
  reason?: string
}

export interface VehicleUnit {
  id: string
  modelId: string
  /** C2C 个人车源不再绑定平台门店，历史数据可能仍保留。 */
  storeId?: string
  ownerId?: string
  plateNo: string
  status: UnitStatus
  /** 旧平台车队字段，仅用于兼容历史数据。 */
  dispatchStatus: 'NONE' | 'PENDING_DISPATCH'
}

export interface User {
  id: string
  name: string
  phone: string
  email?: string
  passwordHash: string
  passwordSalt: string
  createdAt: ISODateTime
  roles: PortalRole[]
  activeIdentity: Identity
  campusId?: string
  studentVerification: VerificationRecord
  ownerVerification: VerificationRecord
  status: 'ACTIVE' | 'SUSPENDED'
  permissions: string[]
}

export interface RenterInfo {
  name: string
  phone: string
  email?: string
  note?: string
}

export type PlanLineType = 'HOUR' | 'HALF_DAY' | 'DAY' | 'WEEK' | 'MONTH'

export interface PlanLine {
  type: PlanLineType
  quantity: number
  unitCents: MoneyCents
  subtotalCents: MoneyCents
  /** 该套餐项实际覆盖的分钟数（HOUR 用于区分计费小时与覆盖时长）。 */
  coveredMinutes?: number
  /** 仅 HOUR 使用：向上取整后的计费小时数。 */
  billedHours?: number
}

export interface PriceQuote {
  rentalDays: number
  planLines: PlanLine[]
  /** 按纯日租计算的基础租金，用于展示套餐优惠。 */
  baseRentCents: MoneyCents
  /** 系统自动匹配的最优套餐租金。 */
  rentSubtotalCents: MoneyCents
  /** 基础租金 - 套餐租金。 */
  packageDiscountCents: MoneyCents
  insuranceSelected: boolean
  insuranceCents: MoneyCents
  oneWayFeeCents: MoneyCents
  couponDiscountCents: MoneyCents
  depositCents: MoneyCents
  /** 租金 + 保险 + 异店费 - 优惠。 */
  amountDueCents: MoneyCents
  /** amountDue + 押金。 */
  totalChargeCents: MoneyCents
}

/**
 * 新计时计价体系的报价快照。
 * 第一阶段仅建立数据结构，五套餐报价与超时费在后续阶段写入。
 */
export interface OrderPricingSnapshot extends PriceQuote {
  version: 2
  startAt: ISODateTime
  endAt: ISODateTime
  durationMinutes: number
  /** 组合中覆盖时长最长的套餐；混合组合时用于订单主套餐展示。 */
  rentalPlan: RentalPlan
  primaryPlan: RentalPlan
  isMixedPlan: boolean
  selectedPlanId: string
  recommendedPlanId: string
  insuranceDays: number
  discountCents: MoneyCents
  netRentCents: MoneyCents
  /** 优惠前租金 + 超时费；优惠券对佣金基数的最终规则尚未确认。 */
  commissionBaseCents: MoneyCents
  /** 优惠后租金 + 超时费，供后续规则确认后切换。 */
  commissionBaseAfterCouponCents: MoneyCents
  commissionRate?: number
  commissionCents?: MoneyCents
  /** 预估车主应收；保险与优惠券资金归属未确认。 */
  ownerReceivableCents?: MoneyCents
  ownerReceivableIsEstimate?: boolean
  overtimeFeeCents: MoneyCents
  couponAllocationStatus?: 'UNCONFIRMED'
  insuranceAllocationStatus?: 'UNCONFIRMED'
}

export interface Coupon {
  id: string
  code: string
  title: string
  description: string
  type: CouponType
  /** FIXED: 分；PERCENT_OFF: 10 表示减免 10%。 */
  value: number
  maxDiscountCents?: MoneyCents
  minSpendCents: MoneyCents
  applicableCategories?: BikeCategory[]
  validFrom: ISODateTime
  validTo: ISODateTime
  totalLimit?: number
  perUserLimit: number
}

export interface UserCoupon {
  id: string
  userId: string
  couponId: string
  status: UserCouponStatus
  claimedAt: ISODateTime
  usedAt?: ISODateTime
  orderId?: string
}

export interface CouponEligibility {
  eligible: boolean
  discountCents: MoneyCents
  reason?: string
}

export interface ExtensionRequest {
  id: string
  oldEndDate: DateString
  newEndDate: DateString
  /** 新订单续租使用的精确时间；旧订单继续使用日期字段。 */
  oldEndAt?: ISODateTime
  newEndAt?: ISODateTime
  rentDeltaCents: MoneyCents
  insuranceDeltaCents: MoneyCents
  adjustmentCents: MoneyCents
  newQuote: PriceQuote
  status: ExtensionStatus
  requestedAt: ISODateTime
  resolvedAt?: ISODateTime
}

export interface EarlyReturnRequest {
  id: string
  requestedAt: ISODateTime
  expectedReturnAt: ISODateTime
  settlementNote: string
  status: EarlyReturnStatus
  resolvedAt?: ISODateTime
  photos: string[]
  note?: string
  isEarly: boolean
}

export type OrderEventType =
  | 'CREATED'
  | 'PAID'
  | 'PAYMENT_FAILED'
  | 'CONFIRMED'
  | 'PICKED_UP'
  | 'EXTENSION_REQUESTED'
  | 'EXTENSION_APPROVED'
  | 'EARLY_RETURN_REQUESTED'
  | 'EARLY_RETURN_APPROVED'
  | 'RETURN_REQUESTED'
  | 'RETURNED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'PAYMENT_EXPIRED'

export interface OrderEvent {
  id: string
  type: OrderEventType
  /** STORE 仅用于兼容历史演示数据，新流程使用 OWNER。 */
  actor: 'USER' | 'OWNER' | 'STORE' | 'SYSTEM'
  at: ISODateTime
  note?: string
}

export interface OrderPayment {
  method: 'MOCK'
  status: PaymentStatus
  amountPaidCents: MoneyCents
  refundedCents: MoneyCents
  paidAt?: ISODateTime
}

export interface HandoverEvidence {
  photos: string[]
  note?: string
  confirmedAt: ISODateTime
  confirmedBy: 'TENANT' | 'OWNER'
}

export interface OrderHandover {
  /** 线下取车交接记录，由租客或车主确认。 */
  pickup?: HandoverEvidence
  /** 线下还车交接记录，由车主确认。 */
  return?: HandoverEvidence
}

export interface OrderReview {
  rating: number
  content: string
  createdAt: ISODateTime
}

export interface HandoverPlan {
  location: string
  time: string
  note?: string
  updatedBy: 'TENANT' | 'OWNER'
  updatedAt: ISODateTime
}

/** 还车结算与超时费记录；第一阶段只定义结构，不实现计费。 */
export interface ReturnSettlement {
  agreedEndAt: ISODateTime
  actualEndAt?: ISODateTime
  graceMinutes: number
  overtimeMinutes: number
  billedOvertimeHours: number
  hourlyRateCents?: MoneyCents
  overtimeFeeCents?: MoneyCents
  status: 'NONE' | 'CALCULATED' | 'NEGOTIATION_REQUIRED' | 'SETTLED'
  note?: string
  calculatedAt?: ISODateTime
}

export interface Order {
  id: string
  orderNo: string
  userId: string
  ownerId: string
  campusId: string
  bikeModelId: string
  unitId: string
  /** 旧日期字段，历史订单继续使用。 */
  startDate: DateString
  endDate: DateString
  rentalDays: number
  /** 新订单的 ISO 时间字段，UTC 存储、Asia/Shanghai 展示。 */
  startAt?: ISODateTime
  endAt?: ISODateTime
  actualStartAt?: ISODateTime
  actualEndAt?: ISODateTime
  acceptedAt?: ISODateTime
  paymentDeadline?: ISODateTime
  rejectedAt?: ISODateTime
  rentalPlan?: RentalPlan
  pricingSnapshot?: OrderPricingSnapshot
  returnSettlement?: ReturnSettlement
  /** 1 表示旧按天/旧状态机订单，2 表示新交易系统订单。 */
  schemaVersion?: 1 | 2
  /** 迁移时保留的原始状态，避免旧 PENDING_PAYMENT 被误认为新语义。 */
  legacyStatus?: OrderStatus
  /** C2C 订单不再绑定平台门店；保留字段仅用于兼容历史演示数据。 */
  pickupStoreId?: string
  returnStoreId?: string
  status: OrderStatus
  renter: RenterInfo
  quote: PriceQuote
  couponId?: string
  payment: OrderPayment
  depositStatus: DepositStatus
  /** 待支付订单的 15 分钟库存锁定截止时间。 */
  expiresAt?: ISODateTime
  extensionRequests: ExtensionRequest[]
  earlyReturnRequest?: EarlyReturnRequest
  events: OrderEvent[]
  cancellation?: {
    reason: string
    cancelledAt: ISODateTime
    refundedCents: MoneyCents
  }
  returnInfo?: {
    returnedAt: ISODateTime
    storeId?: string
    note?: string
    isEarly: boolean
  }
  /** 双方在订单内约定的线下交接时间与地点。 */
  handoverPlan?: HandoverPlan
  /** 线下交接照片与确认记录，照片以数据地址保存在订单中。 */
  handover?: OrderHandover
  /** 订单完成后租客提交的评价。 */
  review?: OrderReview
  /** 订单完成时按校园佣金比例冻结的平台佣金。 */
  commissionCents?: MoneyCents
  /** 订单完成时冻结的车主应收金额。 */
  ownerReceivableCents?: MoneyCents
  /** 对应的结算记录。 */
  settlementId?: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

export interface BookingDraft {
  bikeId: string
  startDate: DateString
  endDate: DateString
  startAt?: ISODateTime
  endAt?: ISODateTime
  selectedPlanId?: string
  /** 兼容旧草稿，C2C 预约不再使用门店。 */
  pickupStoreId?: string
  returnStoreId?: string
  insuranceSelected: boolean
  couponId?: string
  renter: Partial<RenterInfo>
  step: 1 | 2 | 3
  updatedAt: ISODateTime
}

export interface Reservation {
  id: string
  orderId?: string
  unitId: string
  modelId: string
  storeId: string
  startDate: DateString
  endDate: DateString
  source: 'ORDER' | 'SEED'
}

export interface SeedReservation {
  id: string
  unitId: string
  modelId: string
  storeId: string
  startDate: DateString
  endDate: DateString
  reason: string
}

export type DateAvailabilityStatus = 'AVAILABLE' | 'FULL' | 'UNAVAILABLE'

export interface DateAvailability {
  date: DateString
  status: DateAvailabilityStatus
}

export interface AvailabilityResult {
  available: boolean
  freeUnitCount: number
  reason?: 'NO_UNIT' | 'ALL_BOOKED' | 'DATE_INVALID' | 'STORE_UNAVAILABLE'
}

export interface Favorite {
  userId: string
  bikeId: string
  createdAt: ISODateTime
}

export type ComplaintStatus = 'PENDING' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED'
export type RefundStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED'
export type WithdrawalStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED'
export type SettlementStatus = 'PENDING' | 'SETTLED'

export interface Complaint {
  id: string
  orderId?: string
  userId: string
  ownerId?: string
  campusId: string
  subject: string
  description: string
  evidence: string[]
  status: ComplaintStatus
  createdAt: ISODateTime
  resolution?: string
  resolvedAt?: ISODateTime
}

export interface RefundRequest {
  id: string
  orderId: string
  userId: string
  campusId: string
  amountCents: MoneyCents
  reason: string
  status: RefundStatus
  createdAt: ISODateTime
  processedAt?: ISODateTime
}

export interface Withdrawal {
  id: string
  ownerId: string
  campusId: string
  amountCents: MoneyCents
  status: WithdrawalStatus
  requestedAt: ISODateTime
  processedAt?: ISODateTime
}

export interface Settlement {
  id: string
  ownerId: string
  campusId: string
  orderId?: string
  amountCents: MoneyCents
  commissionCents: MoneyCents
  status: SettlementStatus
  period: string
  createdAt: ISODateTime
  settledAt?: ISODateTime
}

export interface Announcement {
  id: string
  title: string
  content: string
  campusId?: string
  audience: 'ALL' | 'TENANT' | 'OWNER' | 'OPERATOR'
  createdAt: ISODateTime
  createdBy: string
}

export interface AuditLog {
  id: string
  actorId: string
  actorName: string
  action: string
  targetType: string
  targetId: string
  detail: string
  campusId?: string
  createdAt: ISODateTime
}

export interface PlatformMessage {
  id: string
  userId: string
  title: string
  content: string
  type: 'ORDER' | 'PAYMENT' | 'PICKUP' | 'RETURN' | 'REFUND' | 'SYSTEM' | 'OWNER'
  read: boolean
  createdAt: ISODateTime
  link?: string
}

export interface PlatformRules {
  commissionRate: number
  cancellationBeforePickup: string
  depositRule: string
  refundRule: string
  vehiclePublishRule: string
  userVerificationRule: string
}

export interface PersistedState {
  /** 1 = 旧按天/旧状态机；2 = 当前数据结构版本。 */
  version: 1 | 2
  users: User[]
  sessionUserId: string | null
  campuses: Campus[]
  bikes: BikeModel[]
  stores: Store[]
  units: VehicleUnit[]
  orders: Order[]
  seedReservations: SeedReservation[]
  coupons: Coupon[]
  userCoupons: UserCoupon[]
  favorites: Favorite[]
  complaints: Complaint[]
  refunds: RefundRequest[]
  withdrawals: Withdrawal[]
  settlements: Settlement[]
  announcements: Announcement[]
  auditLogs: AuditLog[]
  messages: PlatformMessage[]
  platformRules: PlatformRules
  updatedAt: ISODateTime
}

/** 兼容现有导入；状态版本 1 与 2 共用同一结构。 */
export type PersistedStateV1 = PersistedState
/** 语义化别名，供新代码使用。 */
export type PersistedStateV2 = PersistedState
