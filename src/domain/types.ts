export type MoneyCents = number
export type DateString = string
export type ISODateTime = string

export type BikeCategory = 'CITY' | 'FOLDING' | 'LONG_RANGE' | 'RETRO'
export type BikeStatus = 'ACTIVE' | 'INACTIVE'
export type UnitStatus = 'AVAILABLE' | 'MAINTENANCE' | 'RETIRED'

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_CONFIRMATION'
  | 'AWAITING_PICKUP'
  | 'IN_USE'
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

export interface PersistedStateV1 {
  version: 1
  users: User[]
  sessionUserId: string | null
  bikes: BikeModel[]
  stores: Store[]
  units: VehicleUnit[]
  orders: Order[]
  seedReservations: SeedReservation[]
  coupons: Coupon[]
  userCoupons: UserCoupon[]
  favorites: Favorite[]
  updatedAt: ISODateTime
}
