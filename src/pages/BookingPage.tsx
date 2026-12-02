import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { startOfMonth } from 'date-fns'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  ShieldCheck,
  Ticket,
} from 'lucide-react'
import { DateRangeCalendar, type CalendarRange } from '@/components/booking/DateRangeCalendar'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Price } from '@/components/ui/Price'
import { PriceBreakdown } from '@/components/booking/PriceBreakdown'
import { Select } from '@/components/ui/Select'
import { Stepper } from '@/components/ui/Stepper'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { isCouponCurrentlyValid, getCouponEligibility } from '@/domain/coupon'
import {
  addDaysToDateString,
  eachDateInRentalRange,
  formatDateRange,
  todayString,
  validateRentalRange,
} from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import { calculateQuote } from '@/domain/pricing'
import { getDayAvailability, checkAvailability } from '@/domain/availability'
import type { BookingDraft, Coupon } from '@/domain/types'
import {
  clearBookingDraft,
  loadBookingDraft,
  saveBookingDraft,
} from '@/features/booking/bookingDraft'
import { useAppData } from '@/features/appData/AppDataContext'

type PlanTab = 'DAY' | 'WEEK' | 'MONTH'

const steps = [
  { label: '车辆与门店', description: '确认车型、取还门店和日期' },
  { label: '租赁方案', description: '周期、保险和优惠券' },
  { label: '确认订单', description: '租车人信息与费用确认' },
]

interface CouponOption {
  coupon: Coupon
  userCouponId: string
  discountCents: number
}

function isValidStep(value: number): value is 1 | 2 | 3 {
  return value === 1 || value === 2 || value === 3
}

export function BookingPage() {
  const { bikeId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const {
    state,
    currentUser,
    createOrder,
  } = useAppData()
  const { toast } = useToast()
  const now = useMemo(() => new Date(), [])
  const today = todayString(now)
  const bike = state.bikes.find((item) => item.id === bikeId)
  const draft = useMemo(
    () => (bikeId ? loadBookingDraft(bikeId) : null),
    [bikeId],
  )

  const queryStart = searchParams.get('start')
  const queryEnd = searchParams.get('end')
  const queryPickup = searchParams.get('pickup')
  const queryReturn = searchParams.get('return')
  const queryStep = Number(searchParams.get('step'))

  const defaultStart = queryStart ?? draft?.startDate ?? today
  const defaultEnd = queryEnd ?? draft?.endDate ?? addDaysToDateString(today, 4)
  const defaultPickup =
    queryPickup ?? draft?.pickupStoreId ?? state.stores[0]?.id ?? ''
  const defaultReturn =
    queryReturn ?? draft?.returnStoreId ?? defaultPickup

  const [startDate, setStartDate] = useState(defaultStart)
  const [endDate, setEndDate] = useState(defaultEnd)
  const [pickupStoreId, setPickupStoreId] = useState(defaultPickup)
  const [returnStoreId, setReturnStoreId] = useState(defaultReturn)
  const [insuranceSelected, setInsuranceSelected] = useState(
    draft?.insuranceSelected ?? false,
  )
  const [couponId, setCouponId] = useState(draft?.couponId ?? '')
  const [step, setStep] = useState<1 | 2 | 3>(
    isValidStep(queryStep) ? queryStep : (draft?.step ?? 1),
  )
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(now))
  const [renterName, setRenterName] = useState(
    draft?.renter.name ?? currentUser?.name ?? '',
  )
  const [renterPhone, setRenterPhone] = useState(
    draft?.renter.phone ?? currentUser?.phone ?? '',
  )
  const [renterEmail, setRenterEmail] = useState(
    draft?.renter.email ?? currentUser?.email ?? '',
  )
  const [renterNote, setRenterNote] = useState(draft?.renter.note ?? '')
  const [agreed, setAgreed] = useState(false)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const rangeValidation = validateRentalRange(startDate, endDate, now)
  const range: CalendarRange = { startDate, endDate }
  const rangeLabel =
    startDate && endDate
      ? formatDateRange(startDate, endDate)
      : '请选择完整日期'

  const availability = useMemo(() => {
    if (!bike || !pickupStoreId || !rangeValidation.valid) return null
    return checkAvailability({
      modelId: bike.id,
      storeId: pickupStoreId,
      startDate,
      endDate,
      units: state.units,
      stores: state.stores,
      orders: state.orders,
      seedReservations: state.seedReservations,
      now,
    })
  }, [
    bike,
    endDate,
    now,
    pickupStoreId,
    rangeValidation.valid,
    startDate,
    state.orders,
    state.seedReservations,
    state.stores,
    state.units,
  ])

  const baseQuote =
    bike && rangeValidation.valid
      ? calculateQuote({
          bike,
          rentalDays: rangeValidation.days,
          insuranceSelected,
          isOneWay: pickupStoreId !== returnStoreId,
          coupon: null,
          now,
        })
      : null

  const availableCoupons = useMemo<CouponOption[]>(() => {
    if (!currentUser || !bike || !baseQuote) return []
    return state.userCoupons
      .filter(
        (userCoupon) =>
          userCoupon.userId === currentUser.id &&
          userCoupon.status === 'AVAILABLE',
      )
      .flatMap((userCoupon) => {
        const coupon = state.coupons.find(
          (item) => item.id === userCoupon.couponId,
        )
        if (!coupon || !isCouponCurrentlyValid(coupon, now)) return []
        const eligibility = getCouponEligibility(
          coupon,
          baseQuote.rentSubtotalCents,
          bike.category,
          now,
        )
        if (!eligibility.eligible) return []
        return [
          {
            coupon,
            userCouponId: userCoupon.id,
            discountCents: eligibility.discountCents,
          },
        ]
      })
  }, [
    baseQuote,
    bike,
    currentUser,
    now,
    state.coupons,
    state.userCoupons,
  ])

  const effectiveCouponId = availableCoupons.some(
    (item) => item.coupon.id === couponId,
  )
    ? couponId
    : ''
  const selectedCoupon =
    state.coupons.find((coupon) => coupon.id === effectiveCouponId) ?? null

  const quote =
    bike && rangeValidation.valid
      ? calculateQuote({
          bike,
          rentalDays: rangeValidation.days,
          insuranceSelected,
          isOneWay: pickupStoreId !== returnStoreId,
          coupon: selectedCoupon,
          now,
        })
      : null

  const activePlan: PlanTab =
    rangeValidation.valid && rangeValidation.days >= 30
      ? 'MONTH'
      : rangeValidation.valid && rangeValidation.days >= 7
        ? 'WEEK'
        : 'DAY'

  const pickupStore = state.stores.find((store) => store.id === pickupStoreId)
  const returnStore = state.stores.find((store) => store.id === returnStoreId)

  useEffect(() => {
    if (!currentUser) return
    setRenterName((value) => value || currentUser.name)
    setRenterPhone((value) => value || currentUser.phone)
    setRenterEmail((value) => value || currentUser.email || '')
  }, [currentUser])

  useEffect(() => {
    if (!bikeId) return
    const draftToSave: BookingDraft = {
      bikeId,
      startDate,
      endDate,
      pickupStoreId,
      returnStoreId,
      insuranceSelected,
      couponId: effectiveCouponId || undefined,
      renter: {
        name: renterName,
        phone: renterPhone,
        email: renterEmail || undefined,
        note: renterNote || undefined,
      },
      step,
      updatedAt: new Date().toISOString(),
    }
    saveBookingDraft(draftToSave)
  }, [
    bikeId,
    couponId,
    effectiveCouponId,
    endDate,
    insuranceSelected,
    pickupStoreId,
    renterEmail,
    renterName,
    renterNote,
    renterPhone,
    returnStoreId,
    startDate,
    step,
  ])

  if (!bike) {
    return (
      <Container className="py-20">
        <EmptyState
          title="没有找到这个车型"
          description="请返回车型列表重新选择。"
          action={
            <ButtonLink to="/bikes" variant="secondary" size="sm">
              返回车型列表
            </ButtonLink>
          }
        />
      </Container>
    )
  }

  const getDayState = (date: string) =>
    getDayAvailability({
      date,
      modelId: bike.id,
      storeId: pickupStoreId,
      units: state.units,
      stores: state.stores,
      orders: state.orders,
      seedReservations: state.seedReservations,
      now,
    }).status

  const isRangeSelectable = (start: string, end: string) => {
    const validation = validateRentalRange(start, end, now)
    if (!validation.valid) return false
    return eachDateInRentalRange(start, end).every(
      (date) => getDayState(date) === 'AVAILABLE',
    )
  }

  const goToStep = (nextStep: 1 | 2 | 3) => {
    setFormError('')
    setStep(nextStep)
    const next = new URLSearchParams(searchParams)
    next.set('step', String(nextStep))
    setSearchParams(next, { replace: true })
  }

  const validateStepOne = () => {
    if (!rangeValidation.valid) {
      setFormError(rangeValidation.message ?? '请选择有效日期。')
      return false
    }
    if (!pickupStoreId || !returnStoreId) {
      setFormError('请选择取车和还车门店。')
      return false
    }
    if (!availability?.available) {
      setFormError('该门店在所选日期已租满，请更换日期或门店。')
      return false
    }
    setFormError('')
    return true
  }

  const handleNextFromStepOne = () => {
    if (validateStepOne()) goToStep(2)
  }

  const handleNextFromStepTwo = () => {
    if (!validateStepOne()) return
    goToStep(3)
  }

  const handlePlanChange = (value: PlanTab) => {
    const days = value === 'DAY' ? 1 : value === 'WEEK' ? 7 : 30
    setEndDate(addDaysToDateString(startDate || today, days))
  }

  const handleSubmit = () => {
    if (!currentUser) {
      toast({ title: '请先登录后提交订单', tone: 'info' })
      return
    }
    if (!validateStepOne() || !quote) return
    if (renterName.trim().length < 2) {
      setFormError('请输入至少 2 个字符的租车人姓名。')
      return
    }
    if (!/^1[3-9]\d{9}$/.test(renterPhone.trim())) {
      setFormError('请输入正确的 11 位手机号。')
      return
    }
    if (renterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(renterEmail)) {
      setFormError('邮箱格式不正确。')
      return
    }
    if (!agreed) {
      setFormError('请先阅读并同意租赁服务协议。')
      return
    }

    setSubmitting(true)
    setFormError('')
    const result = createOrder({
      bikeModelId: bike.id,
      pickupStoreId,
      returnStoreId,
      startDate,
      endDate,
      insuranceSelected,
      couponId: effectiveCouponId || undefined,
      renter: {
        name: renterName.trim(),
        phone: renterPhone.trim(),
        email: renterEmail.trim() || undefined,
        note: renterNote.trim() || undefined,
      },
    })
    setSubmitting(false)

    if (!result.ok || !result.orderId) {
      setFormError(result.message ?? '订单创建失败，请稍后重试。')
      return
    }

    clearBookingDraft(bike.id)
    toast({
      title: '订单已创建',
      description: '请在 15 分钟内完成模拟支付，否则库存会自动释放。',
      tone: 'success',
    })
    navigate(`/payment/${result.orderId}`)
  }

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Booking
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-3xl">
            预约 {bike.name}
          </h1>
        </div>
        <Link
          to={`/bikes/${bike.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"
        >
          <ArrowLeft size={15} />
          返回车型详情
        </Link>
      </div>

      <Stepper
        className="mt-6 max-w-2xl"
        steps={steps}
        current={step - 1}
        onStepClick={(index) => {
          if (index + 1 < step) goToStep((index + 1) as 1 | 2 | 3)
        }}
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="min-w-0 space-y-5">
          {step === 1 ? (
            <>
              <section className="surface-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-brand-700">STEP 01</p>
                    <h2 className="mt-1 text-lg font-semibold text-ink">车辆与门店</h2>
                    <p className="mt-1 text-xs text-ink-3">
                      确认车型、取还门店和日期，系统会检查该时段库存。
                    </p>
                  </div>
                  <Badge tone={availability?.available ? 'success' : 'warning'}>
                    {rangeValidation.valid
                      ? availability?.available
                        ? '该时段可租'
                        : '已租满'
                      : '待选择日期'}
                  </Badge>
                </div>

                <div className="mt-5 flex gap-4 rounded-xl bg-warm-50 p-4">
                  <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-2">
                    <img
                      src={bike.coverImage}
                      alt={bike.name}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{bike.name}</p>
                    <p className="mt-1 text-xs text-ink-3">
                      {bike.brand} · {bike.modelCode} · {bike.rangeKm}km 续航
                    </p>
                    <p className="mt-2 text-sm text-brand-700">
                      <Price cents={bike.pricing.dailyCents} suffix="/ 天起" size="sm" />
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Select
                    label="取车门店"
                    value={pickupStoreId}
                    onChange={(event) => {
                      const next = event.target.value
                      setPickupStoreId(next)
                      if (returnStoreId === pickupStoreId) setReturnStoreId(next)
                    }}
                    options={state.stores.map((store) => ({
                      value: store.id,
                      label: `${store.name} · ${store.district}`,
                    }))}
                  />
                  <Select
                    label="还车门店"
                    value={returnStoreId}
                    onChange={(event) => setReturnStoreId(event.target.value)}
                    hint={
                      pickupStoreId !== returnStoreId
                        ? '异地还车费 ¥20'
                        : '同店取还，无异地还车费'
                    }
                    options={state.stores.map((store) => ({
                      value: store.id,
                      label: `${store.name} · ${store.district}`,
                    }))}
                  />
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink">选择日期</p>
                    <span className="text-xs text-ink-3">
                      {rangeValidation.valid
                        ? `${formatDateRange(startDate, endDate)} · ${rangeValidation.days} 天`
                        : '请选择开始和结束日期'}
                    </span>
                  </div>
                  <DateRangeCalendar
                    month={calendarMonth}
                    onMonthChange={setCalendarMonth}
                    range={range}
                    onChange={(next) => {
                      if (next.startDate) setStartDate(next.startDate)
                      if (next.endDate) setEndDate(next.endDate)
                      if (next.startDate && !next.endDate) setEndDate('')
                    }}
                    getDayState={getDayState}
                    isRangeSelectable={isRangeSelectable}
                    onRangeError={(message) => toast({ title: message, tone: 'error' })}
                    minDate={today}
                  />
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-ink-3">
                  <Info size={13} className="mt-0.5 shrink-0" />
                  结束日期为还车日，不计入租赁天数；开始日计入。最长租期 90 天。
                </p>
              </section>

              {formError ? <p className="text-sm text-danger">{formError}</p> : null}

              <div className="flex justify-end">
                <Button onClick={handleNextFromStepOne} iconRight={<ArrowRight size={16} />}>
                  下一步：选择租赁方案
                </Button>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <section className="surface-card p-5 sm:p-6">
                <div>
                  <p className="text-xs font-medium text-brand-700">STEP 02</p>
                  <h2 className="mt-1 text-lg font-semibold text-ink">租赁方案</h2>
                  <p className="mt-1 text-xs text-ink-3">
                    日租、周租、月租快捷设置租期；系统始终自动匹配最低价格组合。
                  </p>
                </div>

                <Tabs
                  className="mt-4"
                  items={[
                    { value: 'DAY', label: '日租' },
                    { value: 'WEEK', label: '周租' },
                    { value: 'MONTH', label: '月租' },
                  ]}
                  value={activePlan}
                  onChange={(value) => handlePlanChange(value as PlanTab)}
                />

                <div className="mt-4 rounded-xl bg-warm-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {rangeLabel}
                      </p>
                      <p className="mt-1 text-xs text-ink-3">
                        共 {rangeValidation.valid ? rangeValidation.days : 0} 天 ·{' '}
                        {pickupStore?.name} → {returnStore?.name}
                      </p>
                    </div>
                    <Badge tone="brand">
                      {quote ? `租金 ${formatMoney(quote.rentSubtotalCents)}` : '待计算'}
                    </Badge>
                  </div>
                </div>
                {!availability?.available ? (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs leading-5 text-danger">
                    当前门店和日期已租满，请返回上一步调整日期或更换门店。
                  </p>
                ) : null}

                <div className="mt-5 space-y-3">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 transition hover:border-brand-200">
                    <input
                      type="checkbox"
                      checked={insuranceSelected}
                      onChange={(event) => setInsuranceSelected(event.target.checked)}
                      className="mt-1 size-4 accent-brand-600"
                    />
                    <span className="flex-1">
                      <span className="flex items-center justify-between gap-3 text-sm font-medium text-ink">
                        <span className="inline-flex items-center gap-2">
                          <ShieldCheck size={16} className="text-brand-600" />
                          骑行保险（演示）
                        </span>
                        <span className="text-brand-700">
                          {formatMoney(bike.pricing.insuranceDailyCents)} / 天
                        </span>
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-ink-3">
                        按租赁天数计算，取消订单时随租金一起模拟退款。
                      </span>
                    </span>
                  </label>

                  <div className="rounded-xl border border-line p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                        <Ticket size={16} className="text-brand-600" />
                        优惠券
                      </p>
                      {!currentUser ? (
                        <Link
                          to={`/login?redirect=${encodeURIComponent(`/booking/${bike.id}?step=2`)}`}
                          className="text-xs font-medium text-brand-700 hover:underline"
                        >
                          登录后使用
                        </Link>
                      ) : null}
                    </div>
                    <Select
                      containerClassName="mt-3"
                      label="优惠券"
                      value={effectiveCouponId}
                      onChange={(event) => setCouponId(event.target.value)}
                      disabled={!currentUser || availableCoupons.length === 0}
                      options={[
                        {
                          value: '',
                          label:
                            currentUser && availableCoupons.length > 0
                              ? '不使用优惠券'
                              : '暂无可用于当前订单的优惠券',
                        },
                        ...availableCoupons.map((item) => ({
                          value: item.coupon.id,
                          label: `${item.coupon.title}（减 ${formatMoney(item.discountCents)}）`,
                        })),
                      ]}
                    />
                    {currentUser && availableCoupons.length === 0 ? (
                      <p className="mt-2 text-xs text-ink-3">
                        当前租期或车型不满足已有优惠券的使用条件。
                      </p>
                    ) : null}
                  </div>
                </div>

                {formError ? <p className="mt-3 text-sm text-danger">{formError}</p> : null}
              </section>

              <div className="flex justify-between gap-3">
                <Button variant="secondary" onClick={() => goToStep(1)}>
                  上一步
                </Button>
                <Button onClick={handleNextFromStepTwo} iconRight={<ArrowRight size={16} />}>
                  下一步：确认订单
                </Button>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <section className="surface-card p-5 sm:p-6">
                <div>
                  <p className="text-xs font-medium text-brand-700">STEP 03</p>
                  <h2 className="mt-1 text-lg font-semibold text-ink">确认订单</h2>
                  <p className="mt-1 text-xs text-ink-3">
                    填写租车人信息，确认取还车与费用后提交。订单创建后需在 15 分钟内支付。
                  </p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Input
                    label="租车人姓名"
                    value={renterName}
                    onChange={(event) => setRenterName(event.target.value)}
                    placeholder="请输入姓名"
                    required
                  />
                  <Input
                    label="手机号"
                    type="tel"
                    value={renterPhone}
                    onChange={(event) => setRenterPhone(event.target.value)}
                    placeholder="用于取车核验"
                    required
                  />
                  <Input
                    label="邮箱（选填）"
                    type="email"
                    value={renterEmail}
                    onChange={(event) => setRenterEmail(event.target.value)}
                    placeholder="用于接收订单信息"
                  />
                  <Input
                    label="备注（选填）"
                    value={renterNote}
                    onChange={(event) => setRenterNote(event.target.value)}
                    placeholder="例如：需要头盔"
                  />
                </div>

                <div className="mt-5 space-y-3 rounded-xl bg-warm-50 p-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">取车</span>
                    <span className="text-right text-ink">
                      {pickupStore?.name} · {formatDateRange(startDate, endDate)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">还车</span>
                    <span className="text-right text-ink">
                      {returnStore?.name} · {endDate}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">租期</span>
                    <span className="text-ink">
                      {rangeValidation.valid ? rangeValidation.days : 0} 天
                    </span>
                  </div>
                </div>

                <label className="mt-5 flex items-start gap-2 text-xs leading-6 text-ink-2">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                    className="mt-1 size-4 accent-brand-600"
                  />
                  <span>
                    我已阅读并同意
                    <Link to="/terms" className="mx-1 text-brand-700 hover:underline">
                      租赁服务协议
                    </Link>
                    和
                    <Link to="/privacy" className="mx-1 text-brand-700 hover:underline">
                      隐私政策
                    </Link>
                  </span>
                </label>

                {formError ? <p className="mt-3 text-sm text-danger">{formError}</p> : null}

                {!currentUser ? (
                  <div className="mt-5 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
                    <p className="text-sm font-medium text-brand-900">登录后即可提交订单</p>
                    <p className="mt-1 text-xs leading-5 text-brand-800/70">
                      当前预约信息已保存，登录后会回到这一页。
                    </p>
                    <ButtonLink
                      to={`/login?redirect=${encodeURIComponent(`/booking/${bike.id}?step=3`)}`}
                      className="mt-3"
                      size="sm"
                    >
                      去登录
                    </ButtonLink>
                  </div>
                ) : (
                  <Button
                    className="mt-5"
                    fullWidth
                    size="lg"
                    loading={submitting}
                    onClick={handleSubmit}
                    iconRight={<ArrowRight size={17} />}
                  >
                    提交订单并前往支付
                  </Button>
                )}

                <Button
                  className="mt-3"
                  variant="ghost"
                  fullWidth
                  onClick={() => goToStep(2)}
                >
                  返回修改租赁方案
                </Button>
              </section>
            </>
          ) : null}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24">
          <div className="surface-card p-4 sm:p-5">
            <div className="flex items-center gap-3 border-b border-line pb-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#e9ede7] p-1.5">
                <img
                  src={bike.coverImage}
                  alt={bike.name}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{bike.name}</p>
                <p className="mt-1 text-xs text-ink-3">{rangeLabel}</p>
                <p className="mt-0.5 text-xs text-ink-3">{rangeValidation.days} 天</p>
              </div>
            </div>

            <div className="mt-4">
              {quote ? (
                <PriceBreakdown quote={quote} />
              ) : (
                <EmptyState
                  title="请选择有效租期"
                  description="费用会随日期、保险和优惠券实时更新。"
                />
              )}
            </div>
          </div>

          {step === 1 ? (
            <Button
              className="mt-4"
              fullWidth
              onClick={handleNextFromStepOne}
              disabled={!rangeValidation.valid || !availability?.available}
              iconRight={<ArrowRight size={16} />}
            >
              继续
            </Button>
          ) : null}
          {step === 2 ? (
            <Button
              className="mt-4"
              fullWidth
              onClick={handleNextFromStepTwo}
              disabled={!quote || !availability?.available}
              iconRight={<ArrowRight size={16} />}
            >
              去确认订单
            </Button>
          ) : null}
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-ink-3">
            <Check size={12} className="mt-0.5 shrink-0 text-brand-600" />
            费用明细由系统实时计算；押金在还车或取消后模拟退还。
          </p>
        </aside>
      </div>
    </Container>
  )
}
