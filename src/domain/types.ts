export type MoneyCents = number
export type DateString = string
export type ISODateTime = string

export type BikeCategory = 'CITY' | 'FOLDING' | 'LONG_RANGE' | 'RETRO'
export type BikeStatus = 'ACTIVE' | 'INACTIVE'
export type UnitStatus = 'AVAILABLE' | 'MAINTENANCE' | 'RETIRED'

export type PortalRole = 'TENANT' | 'OWNER' | 'OPERATOR' | 'ADMIN'
export type Identity = 'TENANT' | 'OWNER'
export type VerificationStatus = 'UNSUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
export type VehicleListingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'UNPUBLISHED'
  | 'SUSPENDED'

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_CONFIRMATION'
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
  storeId: string
  plateNo: string
  status: UnitStatus
  /** 还车后进入待调度，不自动改变所属门店。 */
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

export interface PlanLine {
  type: 'MONTH' | 'WEEK' | 'DAY'
  quantity: number
  unitCents: MoneyCents
  subtotalCents: MoneyCents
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
  | 'RETURNED'
  | 'CANCELLED'
  | 'EXPIRED'

export interface OrderEvent {
  id: string
  type: OrderEventType
  actor: 'USER' | 'STORE' | 'SYSTEM'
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

export interface Order {
  id: string
  orderNo: string
  userId: string
  ownerId: string
  campusId: string
  bikeModelId: string
  unitId: string
  startDate: DateString
  endDate: DateString
  rentalDays: number
  pickupStoreId: string
  returnStoreId: string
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
    storeId: string
    note?: string
    isEarly: boolean
  }
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

export interface BookingDraft {
  bikeId: string
  startDate: DateString
  endDate: DateString
  pickupStoreId: string
  returnStoreId: string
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

export interface PersistedStateV1 {
  version: 1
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
