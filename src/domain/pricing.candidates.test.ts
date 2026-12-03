import { describe, expect, it } from 'vitest'
import { bikes } from '@/data/bikes'
import {
  buildPlanOptions,
  createOrderPricingSnapshot,
  MAX_ALTERNATIVE_PLANS,
} from './pricing'
import type { BikeModel, BikePricing } from './types'

const startAt = '2026-12-03T10:00:00.000Z'
const basePricing: BikePricing = {
  hourlyCents: 1000,
  halfDayCents: 10000,
  dailyCents: 12000,
  weeklyCents: 50000,
  monthlyCents: 180000,
  depositCents: 50000,
  insuranceDailyCents: 500,
}
const testBike: BikeModel = { ...bikes[0], pricing: basePricing }

function endAfter(minutes: number): string {
  return new Date(Date.parse(startAt) + minutes * 60_000).toISOString()
}

function planOptions(minutes: number, pricing: BikePricing = basePricing) {
  const result = buildPlanOptions({
    startAt,
    endAt: endAfter(minutes),
    pricing,
  })
  if (!result.ok) throw new Error(result.message)
  return result
}

interface ReferenceCandidate {
  id: string
  rent: number
}

/**
 * 测试用穷举器：仅在小型/中型时长下使用，验证 K-best DP 的排名正确性。
 */
function enumerateTopCandidates(
  minutes: number,
  pricing: BikePricing,
  limit = 6,
): ReferenceCandidate[] {
  const units = minutes / 30
  const hourly = pricing.hourlyCents
  const fixedPlans: Array<{ plan: string; units: number; price: number }> = [
    { plan: 'MONTH', units: 1440, price: pricing.monthlyCents },
    { plan: 'WEEK', units: 336, price: pricing.weeklyCents },
    { plan: 'DAY', units: 48, price: pricing.dailyCents },
    {
      plan: 'HALF_DAY',
      units: 48,
      price: pricing.halfDayCents ?? 0,
    },
  ].filter((plan) => Number.isFinite(plan.price) && plan.price > 0)

  const candidates = new Map<string, number>()

  const walk = (
    index: number,
    remainingUnits: number,
    counts: number[],
    cost: number,
  ) => {
    if (index === fixedPlans.length) {
      if (remainingUnits > 0 && !hourly) return
      const hourMinutes = remainingUnits * 30
      const hourBilled = hourMinutes > 0 ? Math.ceil(hourMinutes / 60) : 0
      const total = cost + hourBilled * (hourly ?? 0)
      const parts: string[] = []
      fixedPlans.forEach((plan, planIndex) => {
        if (counts[planIndex] > 0) {
          parts.push(`${plan.plan}:${counts[planIndex]}`)
        }
      })
      if (hourMinutes > 0) {
        parts.push(`HOUR:${hourMinutes}:${hourBilled}`)
      }
      const id = parts.join('+')
      const existing = candidates.get(id)
      if (existing === undefined || total < existing) {
        candidates.set(id, total)
      }
      return
    }

    const plan = fixedPlans[index]
    const maxCount = Math.floor(remainingUnits / plan.units)
    for (let count = 0; count <= maxCount; count += 1) {
      walk(
        index + 1,
        remainingUnits - count * plan.units,
        [...counts, count],
        cost + count * plan.price,
      )
    }
  }

  walk(0, units, [], 0)

  return [...candidates.entries()]
    .map(([id, rent]) => ({ id, rent }))
    .sort((a, b) => a.rent - b.rent || a.id.localeCompare(b.id))
    .slice(0, limit)
}

describe('pricing candidate ranking', () => {
  it('matches exhaustive top candidates for a 744-hour rental', () => {
    const engine = planOptions(744 * 60)
    const reference = enumerateTopCandidates(744 * 60, basePricing)

    expect(
      engine.options.map((option) => ({
        id: option.id,
        rent: option.rentCents,
      })),
    ).toEqual(reference)
  })

  it('shows at most 5 alternatives, excludes the recommendation and sorts by price', () => {
    const result = planOptions(744 * 60)
    const recommended = result.options[0]

    expect(result.recommendedPlanId).toBe(recommended.id)
    expect(result.options.length).toBeLessThanOrEqual(
      1 + MAX_ALTERNATIVE_PLANS,
    )
    expect(result.alternatives.length).toBeLessThanOrEqual(
      MAX_ALTERNATIVE_PLANS,
    )
    expect(
      result.alternatives.every((option) => option.id !== recommended.id),
    ).toBe(true)

    for (let index = 1; index < result.alternatives.length; index += 1) {
      expect(
        result.alternatives[index - 1].rentCents,
      ).toBeLessThanOrEqual(result.alternatives[index].rentCents)
    }
  })

  it('does not fabricate alternatives when fewer than three exist', () => {
    const day = planOptions(1440)
    expect(day.alternatives.length).toBe(2)
    expect(day.options.length).toBe(3)

    const short = planOptions(90)
    expect(short.alternatives.length).toBe(0)
    expect(short.options.length).toBe(1)
  })

  it('does not duplicate the same plan-count composition', () => {
    const result = planOptions(744 * 60)
    const ids = result.options.map((option) => option.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps HALF_DAY and DAY as independent candidates', () => {
    const result = planOptions(1440)
    const ids = result.options.map((option) => option.id)

    expect(ids).toContain('HALF_DAY:1')
    expect(ids).toContain('DAY:1')
    expect(
      result.options.find((option) => option.id === 'HALF_DAY:1')?.rentCents,
    ).toBe(10000)
    expect(
      result.options.find((option) => option.id === 'DAY:1')?.rentCents,
    ).toBe(12000)
  })

  it('keeps tie ordering stable', () => {
    const tied: BikePricing = {
      ...basePricing,
      halfDayCents: 10000,
      dailyCents: 10000,
    }
    const first = planOptions(1440, tied)
    const second = planOptions(1440, tied)

    expect(first.options.map((option) => option.id)).toEqual(
      second.options.map((option) => option.id),
    )
    expect(first.recommendedPlanId).toBe(second.recommendedPlanId)
    expect(first.alternatives.map((option) => option.id)).toEqual(
      second.alternatives.map((option) => option.id),
    )
  })

  it('never includes a plan whose price is missing', () => {
    const withoutHalfDay: BikePricing = {
      ...basePricing,
      halfDayCents: undefined,
    }
    const result = planOptions(1440, withoutHalfDay)

    expect(
      result.options.some((option) => option.id.includes('HALF_DAY')),
    ).toBe(false)
    expect(result.options.every((option) => option.rentCents > 0)).toBe(true)
  })

  it('keeps every displayed candidate exactly covering the duration', () => {
    const result = planOptions(744 * 60)
    for (const option of result.options) {
      expect(
        option.items.reduce((sum, item) => sum + item.coveredMinutes, 0),
      ).toBe(744 * 60)
      expect(option.coveredMinutes).toBe(744 * 60)
    }
  })

  it('preserves a valid manual selection across quote regeneration', () => {
    const options = planOptions(30 * 60)
    const selected = options.alternatives[0]
    expect(selected).toBeTruthy()

    const first = createOrderPricingSnapshot({
      startAt,
      endAt: endAfter(30 * 60),
      bike: testBike,
      insuranceSelected: false,
      selectedPlanId: selected.id,
    })
    const second = createOrderPricingSnapshot({
      startAt,
      endAt: endAfter(30 * 60),
      bike: testBike,
      insuranceSelected: false,
      selectedPlanId: selected.id,
    })

    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    if (!first.ok || !second.ok) return

    expect(first.selectedPlanId).toBe(selected.id)
    expect(second.selectedPlanId).toBe(selected.id)
    expect(first.quote.rentSubtotalCents).toBe(selected.rentCents)
    expect(second.quote.rentSubtotalCents).toBe(first.quote.rentSubtotalCents)
    expect(first.quote.recommendedPlanId).toBe(first.recommendedPlanId)
  })

  it('returns a clear error for an unknown selected plan', () => {
    const result = createOrderPricingSnapshot({
      startAt,
      endAt: endAfter(30 * 60),
      bike: testBike,
      insuranceSelected: false,
      selectedPlanId: 'UNKNOWN_PLAN',
    })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('INVALID_SELECTED_PLAN')
  })

  it('stays within a bounded time for a 90-day rental', () => {
    const started = performance.now()
    const result = planOptions(90 * 24 * 60)
    const elapsed = performance.now() - started

    expect(result.options.length).toBeLessThanOrEqual(
      1 + MAX_ALTERNATIVE_PLANS,
    )
    expect(result.durationMinutes).toBe(90 * 24 * 60)
    expect(elapsed).toBeLessThan(2000)
  })
})
