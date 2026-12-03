import { getCouponEligibility } from './coupon'
import {
  MIN_HOURLY_RENTAL_MINUTES,
  RENTAL_PLAN_MINUTES,
} from './rentalConfig'
import { getInsuranceDays, validateRentalWindow } from './rentalTime'
import type {
  BikeModel,
  BikePricing,
  Coupon,
  ISODateTime,
  MoneyCents,
  OrderPricingSnapshot,
  PlanLine,
  PriceQuote,
  RentalPlan,
} from './types'

export const ONE_WAY_FEE_CENTS = 2000

interface PlanCandidate {
  months: number
  weeks: number
  days: number
  totalCents: MoneyCents
  blockCount: number
  longTermScore: number
}

export function optimizePlan(
  rentalDays: number,
  pricing: BikePricing,
): { lines: PlanLine[]; totalCents: MoneyCents } {
  if (!Number.isInteger(rentalDays) || rentalDays < 1) {
    throw new Error('rentalDays must be a positive integer')
  }

  const { dailyCents, weeklyCents, monthlyCents } = pricing

  let best: PlanCandidate = {
    months: 0,
    weeks: 0,
    days: rentalDays,
    totalCents: rentalDays * dailyCents,
    blockCount: 1,
    longTermScore: 1,
  }

  for (let months = 0; months <= Math.floor(rentalDays / 30); months += 1) {
    for (let weeks = 0; weeks <= Math.floor((rentalDays - months * 30) / 7); weeks += 1) {
      const days = rentalDays - months * 30 - weeks * 7
      const totalCents =
        months * monthlyCents + weeks * weeklyCents + days * dailyCents
      const blockCount = months + weeks + (days > 0 ? 1 : 0)
      const longTermScore = months * 3 + weeks * 2 + (days > 0 ? 1 : 0)

      const isBetter =
        totalCents < best.totalCents ||
        (totalCents === best.totalCents && blockCount < best.blockCount) ||
        (totalCents === best.totalCents &&
          blockCount === best.blockCount &&
          longTermScore > best.longTermScore)

      if (isBetter) {
        best = { months, weeks, days, totalCents, blockCount, longTermScore }
      }
    }
  }

  const lines: PlanLine[] = []

  if (best.months > 0) {
    lines.push({
      type: 'MONTH',
      quantity: best.months,
      unitCents: monthlyCents,
      subtotalCents: best.months * monthlyCents,
    })
  }

  if (best.weeks > 0) {
    lines.push({
      type: 'WEEK',
      quantity: best.weeks,
      unitCents: weeklyCents,
      subtotalCents: best.weeks * weeklyCents,
    })
  }

  if (best.days > 0) {
    lines.push({
      type: 'DAY',
      quantity: best.days,
      unitCents: dailyCents,
      subtotalCents: best.days * dailyCents,
    })
  }

  return { lines, totalCents: best.totalCents }
}

export interface QuoteInput {
  bike: BikeModel
  rentalDays: number
  insuranceSelected: boolean
  isOneWay: boolean
  coupon?: Coupon | null
  now?: Date
}

export function calculateQuote(input: QuoteInput): PriceQuote {
  const {
    bike,
    rentalDays,
    insuranceSelected,
    isOneWay,
    coupon = null,
    now = new Date(),
  } = input

  const plan = optimizePlan(rentalDays, bike.pricing)
  const baseRentCents = bike.pricing.dailyCents * rentalDays
  const rentSubtotalCents = plan.totalCents
  const packageDiscountCents = Math.max(0, baseRentCents - rentSubtotalCents)
  const insuranceCents = insuranceSelected
    ? bike.pricing.insuranceDailyCents * rentalDays
    : 0
  const oneWayFeeCents = isOneWay ? ONE_WAY_FEE_CENTS : 0

  const couponDiscountCents = coupon
    ? getCouponEligibility(
        coupon,
        rentSubtotalCents,
        bike.category,
        now,
      ).discountCents
    : 0

  const amountDueCents = Math.max(
    0,
    rentSubtotalCents -
      couponDiscountCents +
      insuranceCents +
      oneWayFeeCents,
  )

  return {
    rentalDays,
    planLines: plan.lines,
    baseRentCents,
    rentSubtotalCents,
    packageDiscountCents,
    insuranceSelected,
    insuranceCents,
    oneWayFeeCents,
    couponDiscountCents,
    depositCents: bike.pricing.depositCents,
    amountDueCents,
    totalChargeCents: amountDueCents + bike.pricing.depositCents,
  }
}

export function calculateExtensionAdjustment(oldQuote: PriceQuote, newQuote: PriceQuote) {
  return {
    rentDeltaCents: newQuote.rentSubtotalCents - oldQuote.rentSubtotalCents,
    insuranceDeltaCents: newQuote.insuranceCents - oldQuote.insuranceCents,
    adjustmentCents: newQuote.amountDueCents - oldQuote.amountDueCents,
  }
}

export function formatPlanLines(lines: PlanLine[]): string {
  return lines
    .map((line) => {
      if (line.type === 'MONTH') return `${line.quantity} 个月`
      if (line.type === 'WEEK') return `${line.quantity} 周`
      if (line.type === 'HALF_DAY') return `${line.quantity} 个半日`
      if (line.type === 'HOUR') return `${line.quantity} 小时`
      return `${line.quantity} 天`
    })
    .join(' + ')
}

/* -------------------------------------------------------------------------- */
/* 五套餐计价引擎                                                              */
/* -------------------------------------------------------------------------- */

export interface PlanOptionItem {
  plan: RentalPlan
  /** 固定套餐块数；HOUR 固定为 1 个连续小时段。 */
  blocks: number
  coveredMinutes: number
  /** 仅 HOUR 使用：向上取整后的计费小时数。 */
  billedHours?: number
  unitCents: MoneyCents
  amountCents: MoneyCents
}

export interface PlanOption {
  id: string
  items: PlanOptionItem[]
  coveredMinutes: number
  rentCents: MoneyCents
  isLowestPrice: boolean
}

export type PlanPricingFailureReason =
  | 'INVALID_WINDOW'
  | 'BELOW_MIN_DURATION'
  | 'NO_VALID_COMBINATION'
  | 'INVALID_SELECTED_PLAN'
  | 'INVALID_COMMISSION_RATE'

export type PlanOptionsResult =
  | {
      ok: true
      durationMinutes: number
      /** 推荐方案 + 最多 5 个价格排名靠前的其他方案。 */
      options: PlanOption[]
      alternatives: PlanOption[]
      recommendedPlanId: string
    }
  | {
      ok: false
      reason: PlanPricingFailureReason
      message: string
      durationMinutes?: number
    }

export interface BuildPlanOptionsInput {
  startAt: ISODateTime
  endAt: ISODateTime
  pricing: BikePricing
}

export interface CreateRentalQuoteInput {
  startAt: ISODateTime
  endAt: ISODateTime
  bike: BikeModel
  insuranceSelected: boolean
  coupon?: Coupon | null
  /** 租客已确认的方案；未提供时使用系统推荐。 */
  selectedPlanId?: string
  commissionRate?: number
  now?: Date
}

export type RentalQuoteResult =
  | {
      ok: true
      quote: OrderPricingSnapshot
      options: PlanOption[]
      alternatives: PlanOption[]
      recommendedPlanId: string
      selectedPlanId: string
    }
  | {
      ok: false
      reason: PlanPricingFailureReason
      message: string
      durationMinutes?: number
    }

interface FixedPlanDefinition {
  plan: RentalPlan
  minutes: number
  priceCents: MoneyCents
}

const PLAN_DISPLAY_ORDER: RentalPlan[] = [
  'MONTH',
  'WEEK',
  'DAY',
  'HALF_DAY',
  'HOUR',
]

/** 推荐方案之外最多展示 5 个其他有效组合。 */
export const MAX_ALTERNATIVE_PLANS = 5

/**
 * 每个固定覆盖分钟数保留的前 K 个固定套餐结构。
 * 展示需要 1 个推荐 + 5 个替代，因此 12 足以覆盖同价/去重情况。
 */
const K_BEST_FIXED_PER_UNIT = 12

function isPositivePrice(value: number | undefined): value is number {
  return (
    typeof value === 'number' && Number.isFinite(value) && value > 0
  )
}

function getFixedPlans(pricing: BikePricing): FixedPlanDefinition[] {
  const definitions: Array<{
    plan: RentalPlan
    priceCents: number | undefined
  }> = [
    { plan: 'MONTH', priceCents: pricing.monthlyCents },
    { plan: 'WEEK', priceCents: pricing.weeklyCents },
    { plan: 'DAY', priceCents: pricing.dailyCents },
    { plan: 'HALF_DAY', priceCents: pricing.halfDayCents },
  ]

  return definitions
    .filter(
      (item): item is { plan: RentalPlan; priceCents: number } =>
        isPositivePrice(item.priceCents),
    )
    .map((item) => ({
      plan: item.plan,
      minutes: RENTAL_PLAN_MINUTES[item.plan],
      priceCents: Math.round(item.priceCents),
    }))
}

function emptyCounts(): Record<RentalPlan, number> {
  return {
    HOUR: 0,
    HALF_DAY: 0,
    DAY: 0,
    WEEK: 0,
    MONTH: 0,
  }
}

function buildOption(
  counts: Record<RentalPlan, number>,
  hourCoveredMinutes: number,
  durationMinutes: number,
  fixedPlans: FixedPlanDefinition[],
  hourlyCents: number | undefined,
): PlanOption | null {
  const byPlan = new Map(fixedPlans.map((plan) => [plan.plan, plan]))
  const items: PlanOptionItem[] = []
  let coveredMinutes = 0

  for (const plan of PLAN_DISPLAY_ORDER) {
    if (plan === 'HOUR') continue
    const count = counts[plan] ?? 0
    if (count <= 0) continue
    const definition = byPlan.get(plan)
    if (!definition) return null
    const itemCovered = count * definition.minutes
    coveredMinutes += itemCovered
    items.push({
      plan,
      blocks: count,
      coveredMinutes: itemCovered,
      unitCents: definition.priceCents,
      amountCents: count * definition.priceCents,
    })
  }

  if (hourCoveredMinutes > 0) {
    if (!isPositivePrice(hourlyCents)) return null
    const billedHours = Math.ceil(hourCoveredMinutes / 60)
    coveredMinutes += hourCoveredMinutes
    items.push({
      plan: 'HOUR',
      blocks: 1,
      coveredMinutes: hourCoveredMinutes,
      billedHours,
      unitCents: hourlyCents,
      amountCents: billedHours * hourlyCents,
    })
  }

  if (coveredMinutes !== durationMinutes || items.length === 0) {
    return null
  }

  const rentCents = items.reduce(
    (sum, item) => sum + item.amountCents,
    0,
  )
  const id = items
    .map((item) => {
      if (item.plan === 'HOUR') {
        return `HOUR:${item.coveredMinutes}:${item.billedHours}`
      }
      return `${item.plan}:${item.blocks}`
    })
    .join('+')

  return {
    id,
    items,
    coveredMinutes,
    rentCents,
    isLowestPrice: false,
  }
}

interface FixedCombo {
  id: string
  counts: Record<RentalPlan, number>
  costCents: MoneyCents
}

function fixedComboId(counts: Record<RentalPlan, number>): string {
  return `M${counts.MONTH}-W${counts.WEEK}-D${counts.DAY}-H${counts.HALF_DAY}`
}

/**
 * 对每个“固定套餐覆盖单位数”保留前 K 个不同的固定套餐结构。
 * 这是有界 K-best DP，不穷举全部计数组合。
 */
function buildKBestFixedCombos(
  units: number,
  fixedPlans: FixedPlanDefinition[],
): FixedCombo[][] {
  const result: FixedCombo[][] = Array.from(
    { length: units + 1 },
    () => [],
  )
  result[0] = [
    {
      id: fixedComboId(emptyCounts()),
      counts: emptyCounts(),
      costCents: 0,
    },
  ]

  for (let unit = 1; unit <= units; unit += 1) {
    const candidates = new Map<string, FixedCombo>()

    for (const definition of fixedPlans) {
      const blockUnits = definition.minutes / 30
      if (unit < blockUnits) continue
      const previousCombos = result[unit - blockUnits]
      if (previousCombos.length === 0) continue

      for (const previous of previousCombos) {
        const counts = { ...previous.counts }
        counts[definition.plan] += 1
        const id = fixedComboId(counts)
        const costCents = previous.costCents + definition.priceCents
        const existing = candidates.get(id)
        if (!existing || costCents < existing.costCents) {
          candidates.set(id, { id, counts, costCents })
        }
      }
    }

    result[unit] = [...candidates.values()]
      .sort(
        (a, b) => a.costCents - b.costCents || a.id.localeCompare(b.id),
      )
      .slice(0, K_BEST_FIXED_PER_UNIT)
  }

  return result
}

/**
 * 生成报价候选方案。
 *
 * 算法：
 * - 以 30 分钟为单位的 K-best 动态规划，保留每个固定覆盖量的前 K 个结构；
 * - 每个固定覆盖量再与 HOUR 余量组合；
 * - 全部有效候选中按总价排序，取全局最低价作为推荐，再取最多 5 个替代。
 *
 * 复杂度：
 * - 固定组合 DP：O(units × fixedPlanCount × K)，K = 12；
 * - 组合汇总：O(units × K)；
 * - 总排序：O((units × K) log(units × K))。
 * 不产生指数级组合增长。
 */
export function buildPlanOptions(
  input: BuildPlanOptionsInput,
): PlanOptionsResult {
  const window = validateRentalWindow(input.startAt, input.endAt)
  if (!window.valid) {
    return {
      ok: false,
      reason: 'INVALID_WINDOW',
      message: window.message ?? '预约时间无效。',
      durationMinutes: window.minutes,
    }
  }

  const durationMinutes = window.minutes
  if (durationMinutes < MIN_HOURLY_RENTAL_MINUTES) {
    return {
      ok: false,
      reason: 'BELOW_MIN_DURATION',
      message: `小时租最低 ${MIN_HOURLY_RENTAL_MINUTES / 60} 小时。`,
      durationMinutes,
    }
  }

  if (durationMinutes % 30 !== 0) {
    return {
      ok: false,
      reason: 'INVALID_WINDOW',
      message: '时间需按 30 分钟粒度选择。',
      durationMinutes,
    }
  }

  const fixedPlans = getFixedPlans(input.pricing)
  const hourlyCents = isPositivePrice(input.pricing.hourlyCents)
    ? Math.round(input.pricing.hourlyCents)
    : undefined

  const units = durationMinutes / 30
  const bestFixed = buildKBestFixedCombos(units, fixedPlans)
  const combined = new Map<string, PlanOption>()

  for (let fixedUnits = 0; fixedUnits <= units; fixedUnits += 1) {
    const fixedCombos = bestFixed[fixedUnits]
    if (fixedCombos.length === 0) continue
    const hourCoveredMinutes = (units - fixedUnits) * 30
    if (hourCoveredMinutes > 0 && !hourlyCents) continue

    for (const combo of fixedCombos) {
      const option = buildOption(
        combo.counts,
        hourCoveredMinutes,
        durationMinutes,
        fixedPlans,
        hourlyCents,
      )
      if (option) combined.set(option.id, option)
    }
  }

  if (combined.size === 0) {
    return {
      ok: false,
      reason: 'NO_VALID_COMBINATION',
      message: '当前价格与时长无法组成有效套餐方案。',
      durationMinutes,
    }
  }

  const sorted = [...combined.values()].sort(
    (a, b) => a.rentCents - b.rentCents || a.id.localeCompare(b.id),
  )
  const lowestPrice = sorted[0].rentCents
  const annotated = sorted.map((option) => ({
    ...option,
    isLowestPrice: option.rentCents === lowestPrice,
  }))

  const recommended = annotated[0]
  const alternatives = annotated.slice(1, 1 + MAX_ALTERNATIVE_PLANS)

  return {
    ok: true,
    durationMinutes,
    options: [recommended, ...alternatives],
    alternatives,
    recommendedPlanId: recommended.id,
  }
}

function choosePrimaryPlan(option: PlanOption): RentalPlan {
  return [...option.items].sort((a, b) => {
    if (b.coveredMinutes !== a.coveredMinutes) {
      return b.coveredMinutes - a.coveredMinutes
    }
    return (
      PLAN_DISPLAY_ORDER.indexOf(a.plan) -
      PLAN_DISPLAY_ORDER.indexOf(b.plan)
    )
  })[0].plan
}

/**
 * 为租客已确认的套餐组合生成完整报价快照。
 * 未提供 selectedPlanId 时使用推荐方案；提供后绝不自动替换。
 */
export function createOrderPricingSnapshot(
  input: CreateRentalQuoteInput,
): RentalQuoteResult {
  const planResult = buildPlanOptions({
    startAt: input.startAt,
    endAt: input.endAt,
    pricing: input.bike.pricing,
  })
  if (!planResult.ok) return planResult

  const recommendedPlanId = planResult.recommendedPlanId
  const selectedPlanId = input.selectedPlanId ?? recommendedPlanId
  const selected = planResult.options.find(
    (option) => option.id === selectedPlanId,
  )
  if (!selected) {
    return {
      ok: false,
      reason: 'INVALID_SELECTED_PLAN',
      message: '所选套餐组合不可用，请重新选择。',
      durationMinutes: planResult.durationMinutes,
    }
  }

  if (
    input.commissionRate !== undefined &&
    (!Number.isFinite(input.commissionRate) ||
      input.commissionRate < 0 ||
      input.commissionRate > 1)
  ) {
    return {
      ok: false,
      reason: 'INVALID_COMMISSION_RATE',
      message: '佣金比例需在 0 到 1 之间。',
      durationMinutes: planResult.durationMinutes,
    }
  }

  const durationMinutes = planResult.durationMinutes
  const rentSubtotalCents = selected.rentCents
  const insuranceDays = getInsuranceDays(durationMinutes)
  const insuranceCents = input.insuranceSelected
    ? Math.round(
        insuranceDays * Math.max(0, input.bike.pricing.insuranceDailyCents),
      )
    : 0
  const couponDiscountCents = input.coupon
    ? getCouponEligibility(
        input.coupon,
        rentSubtotalCents,
        input.bike.category,
        input.now,
      ).discountCents
    : 0
  const discountCents = Math.max(
    0,
    Math.min(couponDiscountCents, rentSubtotalCents),
  )
  const netRentCents = Math.max(0, rentSubtotalCents - discountCents)
  const overtimeFeeCents = 0
  const commissionBaseCents = rentSubtotalCents + overtimeFeeCents
  const commissionBaseAfterCouponCents =
    netRentCents + overtimeFeeCents
  const commissionRate = input.commissionRate
  const commissionCents =
    commissionRate !== undefined
      ? Math.round(commissionBaseCents * commissionRate)
      : undefined
  const ownerReceivableCents =
    commissionCents !== undefined
      ? Math.max(0, commissionBaseCents - commissionCents)
      : undefined
  const depositCents = Math.max(
    0,
    Math.round(input.bike.pricing.depositCents),
  )
  const amountDueCents =
    netRentCents + insuranceCents + overtimeFeeCents
  const totalChargeCents = amountDueCents + depositCents
  const primaryPlan = choosePrimaryPlan(selected)

  const planLines: PlanLine[] = selected.items.map((item) => ({
    type: item.plan,
    quantity:
      item.plan === 'HOUR'
        ? item.billedHours ?? 1
        : item.blocks,
    unitCents: item.unitCents,
    subtotalCents: item.amountCents,
    coveredMinutes: item.coveredMinutes,
    ...(item.plan === 'HOUR' ? { billedHours: item.billedHours } : {}),
  }))

  const quote: OrderPricingSnapshot = {
    version: 2,
    startAt: input.startAt,
    endAt: input.endAt,
    durationMinutes,
    rentalPlan: primaryPlan,
    primaryPlan,
    isMixedPlan: selected.items.length > 1,
    selectedPlanId,
    recommendedPlanId,
    rentalDays: Math.ceil(durationMinutes / 1440),
    planLines,
    baseRentCents: rentSubtotalCents,
    rentSubtotalCents,
    packageDiscountCents: 0,
    insuranceSelected: input.insuranceSelected,
    insuranceCents,
    insuranceDays,
    oneWayFeeCents: 0,
    couponDiscountCents: discountCents,
    discountCents,
    depositCents,
    netRentCents,
    overtimeFeeCents,
    commissionBaseCents,
    commissionBaseAfterCouponCents,
    commissionRate,
    commissionCents,
    ownerReceivableCents,
    ownerReceivableIsEstimate:
      ownerReceivableCents !== undefined ? true : undefined,
    amountDueCents,
    totalChargeCents,
    couponAllocationStatus: 'UNCONFIRMED',
    insuranceAllocationStatus: 'UNCONFIRMED',
  }

  return {
    ok: true,
    quote,
    options: planResult.options,
    alternatives: planResult.alternatives,
    recommendedPlanId,
    selectedPlanId,
  }
}

export function isPricingSane(pricing: BikePricing): boolean {
  return (
    pricing.dailyCents > 0 &&
    pricing.weeklyCents > 0 &&
    pricing.monthlyCents > 0 &&
    pricing.weeklyCents < pricing.dailyCents * 7 &&
    pricing.monthlyCents < pricing.dailyCents * 30 &&
    pricing.monthlyCents < pricing.weeklyCents * 4 &&
    pricing.depositCents >= 0 &&
    pricing.insuranceDailyCents >= 0
  )
}
