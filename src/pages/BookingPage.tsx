import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { startOfMonth } from 'date-fns'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import {
  DateRangeCalendar,
  type CalendarRange,
} from '@/components/booking/DateRangeCalendar'
import { PriceBreakdown } from '@/components/booking/PriceBreakdown'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Price } from '@/components/ui/Price'
import { Select } from '@/components/ui/Select'
import { Stepper } from '@/components/ui/Stepper'
import { useToast } from '@/components/ui/Toast'
import { getVehicleAvailability } from '@/domain/availability'
import {
  addDaysToDateString,
  todayString,
} from '@/domain/dates'
import { formatMoney } from '@/domain/money'
import {
  buildPlanOptions,
  createOrderPricingSnapshot,
  type PlanOption,
} from '@/domain/pricing'
import { RENTAL_PLAN_LABELS } from '@/domain/rentalConfig'
import {
  formatShanghaiDateTime,
  getShanghaiDateString,
  parseShanghaiDateTime,
  validateRentalWindow,
} from '@/domain/rentalTime'
import type { ISODateTime } from '@/domain/types'
import {
  clearBookingDraft,
  loadBookingDraft,
  saveBookingDraft,
} from '@/features/booking/bookingDraft'
import { useAppData } from '@/features/appData/AppDataContext'
import { cn } from '@/lib/cn'

const steps = [
  { label: '车辆与时间', description: '确认车型、精确时间与可租状态' },
  { label: '套餐方案', description: '选择套餐组合与保险' },
  { label: '提交申请', description: '租车人信息与费用确认' },
]

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2)
  const minute = index % 2 === 0 ? '00' : '30'
  const value = `${String(hour).padStart(2, '0')}:${minute}`
  return { value, label: value }
})

function isValidStep(value: number): value is 1 | 2 | 3 {
  return value === 1 || value === 2 || value === 3
}

function describeOption(option: PlanOption): string {
  return option.items
    .map((item) => {
      if (item.plan === 'HOUR') {
        return `${item.billedHours} 小时`
      }
      return `${item.blocks} ${RENTAL_PLAN_LABELS[item.plan]}`
    })
    .join(' + ')
}

export function BookingPage() {
  const { bikeId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { state, currentUser, createRentalRequest } = useAppData()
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
  const queryStep = Number(searchParams.get('step'))

  const draftStartDate = draft?.startAt
    ? getShanghaiDateString(draft.startAt)
    : null
  const draftEndDate = draft?.endAt
    ? getShanghaiDateString(draft.endAt)
    : null
  const draftStartTime = draft?.startAt
    ? formatShanghaiDateTime(draft.startAt)?.slice(11, 16)
    : null
  const draftEndTime = draft?.endAt
    ? formatShanghaiDateTime(draft.endAt)?.slice(11, 16)
    : null

  const defaultStart =
    queryStart ??
    draftStartDate ??
    draft?.startDate ??
    addDaysToDateString(today, 1)
  const defaultEnd =
    queryEnd ?? draftEndDate ?? draft?.endDate ?? defaultStart

  const [startDate, setStartDate] = useState(defaultStart)
  const [endDate, setEndDate] = useState(defaultEnd || defaultStart)
  const [startTime, setStartTime] = useState(draftStartTime ?? '10:00')
  const [endTime, setEndTime] = useState(draftEndTime ?? '12:00')
  const [insuranceSelected, setInsuranceSelected] = useState(
    draft?.insuranceSelected ?? false,
  )
  const [selectedPlanId, setSelectedPlanId] = useState(
    draft?.selectedPlanId ?? '',
  )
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

  const startAt: ISODateTime | null =
    startDate && startTime
      ? parseShanghaiDateTime(`${startDate}T${startTime}`)
      : null
  const endAt: ISODateTime | null =
    endDate && endTime
      ? parseShanghaiDateTime(`${endDate}T${endTime}`)
      : null

  const windowValidation =
    startAt && endAt ? validateRentalWindow(startAt, endAt) : null
  const startInFuture = Boolean(startAt && Date.parse(startAt) > now.getTime())
  const withinOwnerWindow = Boolean(
    bike &&
      startDate &&
      endDate &&
      (!bike.availableFrom || startDate >= bike.availableFrom) &&
      (!bike.availableTo || endDate <= bike.availableTo),
  )
  const range: CalendarRange = { startDate, endDate }

  const availability = useMemo(() => {
    if (!bike || !startAt || !endAt || !windowValidation?.valid) return null
    return getVehicleAvailability({
      modelId: bike.id,
      startAt,
      endAt,
      orders: state.orders,
      now,
    })
  }, [bike, startAt, endAt, windowValidation?.valid, state.orders, now])

  const planResult = useMemo(() => {
    if (!bike || !startAt || !endAt || !windowValidation?.valid) return null
    return buildPlanOptions({
      startAt,
      endAt,
      pricing: bike.pricing,
    })
  }, [bike, startAt, endAt, windowValidation?.valid])

  const activeOption =
    planResult?.ok && selectedPlanId
      ? planResult.options.find((option) => option.id === selectedPlanId)
      : undefined
  const selectionInvalid =
    Boolean(selectedPlanId) &&
    Boolean(planResult?.ok) &&
    !activeOption

  const quoteResult = useMemo(() => {
    if (!bike || !startAt || !endAt || !activeOption) return null
    return createOrderPricingSnapshot({
      startAt,
      endAt,
      bike,
      insuranceSelected,
      selectedPlanId: activeOption.id,
      now,
    })
  }, [bike, startAt, endAt, activeOption, insuranceSelected, now])

  const quote = quoteResult?.ok ? quoteResult.quote : null
  const timeLabel =
    startAt && endAt
      ? `${formatShanghaiDateTime(startAt) ?? ''} — ${
          formatShanghaiDateTime(endAt) ?? ''
        }`
      : '请选择完整的开始与结束时间'
  const durationLabel = windowValidation?.valid
    ? `${Math.floor(windowValidation.minutes / 60)} 小时${
        windowValidation.minutes % 60 ? ` ${windowValidation.minutes % 60} 分钟` : ''
      }`
    : '待选择'

  useEffect(() => {
    if (!currentUser) return
    setRenterName((value) => value || currentUser.name)
    setRenterPhone((value) => value || currentUser.phone)
    setRenterEmail((value) => value || currentUser.email || '')
  }, [currentUser])

  useEffect(() => {
    if (!bikeId) return
    saveBookingDraft({
      bikeId,
      startDate,
      endDate,
      startAt: startAt ?? undefined,
      endAt: endAt ?? undefined,
      selectedPlanId: selectedPlanId || undefined,
      insuranceSelected,
      renter: {
        name: renterName,
        phone: renterPhone,
        email: renterEmail || undefined,
        note: renterNote || undefined,
      },
      step,
      updatedAt: new Date().toISOString(),
    })
  }, [
    bikeId,
    endDate,
    endTime,
    insuranceSelected,
    renterEmail,
    renterName,
    renterNote,
    renterPhone,
    selectedPlanId,
    startDate,
    startTime,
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

  const getDayState = (date: string) => {
    if (date < today) return 'UNAVAILABLE'
    if (bike.availableFrom && date < bike.availableFrom) return 'UNAVAILABLE'
    if (bike.availableTo && date > bike.availableTo) return 'UNAVAILABLE'
    return 'AVAILABLE'
  }

  const isRangeSelectable = (start: string, end: string) => {
    if (!start || !end || start > end) return false
    if (start < today) return false
    if (bike.availableFrom && start < bike.availableFrom) return false
    if (bike.availableTo && end > bike.availableTo) return false
    return true
  }

  const goToStep = (nextStep: 1 | 2 | 3) => {
    setFormError('')
    setStep(nextStep)
    const next = new URLSearchParams(searchParams)
    next.set('step', String(nextStep))
    setSearchParams(next, { replace: true })
  }

  const validateTime = () => {
    if (!startAt || !endAt) {
      setFormError('请选择完整的开始和结束时间。')
      return false
    }
    if (!windowValidation?.valid) {
      setFormError(windowValidation?.message ?? '预约时间无效。')
      return false
    }
    if (windowValidation.minutes < 60) {
      setFormError('最短预约时长为 60 分钟。')
      return false
    }
    if (!startInFuture) {
      setFormError('开始时间必须晚于当前时间。')
      return false
    }
    if (!withinOwnerWindow) {
      setFormError('所选日期不在车主设置的可租时间内。')
      return false
    }
    if (!availability?.available) {
      if (availability?.reason === 'UNRESOLVED_ORDER_TIME') {
        setFormError('存在无法判断时间的历史订单，暂不可自动预约。')
      } else {
        setFormError('该时间段已被其他有效订单占用，请更换时间。')
      }
      return false
    }
    setFormError('')
    return true
  }

  const handleNextFromStepOne = () => {
    if (validateTime()) goToStep(2)
  }

  const handleNextFromStepTwo = () => {
    if (!validateTime()) return
    if (!activeOption || !quote) {
      setFormError(
        selectionInvalid
          ? '原套餐方案已失效，请重新选择。'
          : '请选择套餐组合。',
      )
      return
    }
    goToStep(3)
  }

  const handleSubmit = () => {
    if (!currentUser) {
      toast({ title: '请先登录后提交预约申请', tone: 'info' })
      return
    }
    if (!startAt || !endAt) return
    if (!validateTime()) return
    if (!activeOption || !quote) {
      setFormError('请先选择有效的套餐方案。')
      return
    }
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
    const result = createRentalRequest({
      bikeModelId: bike.id,
      startAt,
      endAt,
      selectedPlanId: activeOption.id,
      insuranceSelected,
      renter: {
        name: renterName.trim(),
        phone: renterPhone.trim(),
        email: renterEmail.trim() || undefined,
        note: renterNote.trim() || undefined,
      },
    })
    setSubmitting(false)

    if (!result.ok || !result.orderId) {
      setFormError(result.message ?? '预约申请提交失败，请稍后重试。')
      return
    }

    clearBookingDraft(bike.id)
    toast({
      title: '预约申请已提交',
      description: '请等待车主接受，接受后再进行支付。',
      tone: 'success',
    })
    navigate(`/account/orders/${result.orderId}`)
  }

  const availabilityBadge = (() => {
    if (!windowValidation?.valid) {
      return <Badge tone="warning">待选择时间</Badge>
    }
    if (!startInFuture) {
      return <Badge tone="danger">开始时间已过</Badge>
    }
    if (!withinOwnerWindow) {
      return <Badge tone="danger">不在可租日期内</Badge>
    }
    if (!availability) {
      return <Badge tone="warning">待检查</Badge>
    }
    if (availability.available) {
      return <Badge tone="success">该时段可预约</Badge>
    }
    return <Badge tone="danger">该时段不可预约</Badge>
  })()

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Booking request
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
                    <h2 className="mt-1 text-lg font-semibold text-ink">车辆与时间</h2>
                    <p className="mt-1 text-xs text-ink-3">
                      精确到 30 分钟选择时间。车主接受后会重新检查一次占用情况。
                    </p>
                  </div>
                  {availabilityBadge}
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

                <div className="mt-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink">选择日期</p>
                    <span className="text-xs text-ink-3">{timeLabel}</span>
                  </div>
                  <DateRangeCalendar
                    month={calendarMonth}
                    onMonthChange={setCalendarMonth}
                    range={range}
                    onChange={(next) => {
                      if (next.startDate) setStartDate(next.startDate)
                      if (next.endDate) setEndDate(next.endDate)
                      if (next.startDate && !next.endDate) {
                        setEndDate(next.startDate)
                      }
                    }}
                    getDayState={getDayState}
                    isRangeSelectable={isRangeSelectable}
                    onRangeError={(message) =>
                      toast({ title: message, tone: 'error' })
                    }
                    minDate={today}
                  />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Select
                    label="开始时间"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    options={timeOptions}
                  />
                  <Select
                    label="结束时间"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    options={timeOptions}
                  />
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-ink-3">
                  <Info size={13} className="mt-0.5 shrink-0" />
                  时间粒度为 30 分钟，最短 60 分钟。租客提交申请后需等待车主接受，
                  接受前车辆时间段不会被锁定。
                </p>
              </section>

              {formError ? <p className="text-sm text-danger">{formError}</p> : null}

              <div className="flex justify-end">
                <Button
                  onClick={handleNextFromStepOne}
                  disabled={!windowValidation?.valid || !availability?.available}
                  iconRight={<ArrowRight size={16} />}
                >
                  下一步：选择套餐方案
                </Button>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <section className="surface-card p-5 sm:p-6">
                <div>
                  <p className="text-xs font-medium text-brand-700">STEP 02</p>
                  <h2 className="mt-1 text-lg font-semibold text-ink">套餐方案</h2>
                  <p className="mt-1 text-xs text-ink-3">
                    系统推荐最低价组合，也可以手动选择其他有效方案。选择不会被自动替换。
                  </p>
                </div>

                <div className="mt-4 rounded-xl bg-warm-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{timeLabel}</p>
                      <p className="mt-1 text-xs text-ink-3">
                        实际时长 {durationLabel} · 线下与车主自行交接
                      </p>
                    </div>
                    {planResult?.ok ? (
                      <Badge tone="brand">
                        {planResult.options.length - 1} 个其他方案
                      </Badge>
                    ) : null}
                  </div>
                </div>

                {!planResult?.ok ? (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-warning">
                    {planResult?.message ??
                      '当前时间无法生成套餐方案，请返回调整时间。'}
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {planResult.options.map((option) => {
                      const isSelected = activeOption?.id === option.id
                      const isRecommended =
                        planResult.recommendedPlanId === option.id
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlanId(option.id)
                            setFormError('')
                          }}
                          className={cn(
                            'flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition',
                            isSelected
                              ? 'border-brand-500 bg-brand-50/60'
                              : 'border-line bg-white hover:border-brand-200',
                          )}
                        >
                          <span className="min-w-0">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-ink">
                                {describeOption(option)}
                              </span>
                              {isRecommended ? (
                                <Badge tone="success" icon={<Sparkles size={11} />}>
                                  最低价推荐
                                </Badge>
                              ) : null}
                            </span>
                            <span className="mt-1 block text-xs text-ink-3">
                              覆盖 {option.coveredMinutes} 分钟
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="num block text-base font-semibold text-brand-700">
                              {formatMoney(option.rentCents)}
                            </span>
                            {isSelected ? (
                              <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-brand-700">
                                <Check size={12} />
                                已选择
                              </span>
                            ) : null}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {selectionInvalid ? (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-danger">
                    原套餐方案已失效，请重新选择。
                  </p>
                ) : null}

                <div className="mt-5 space-y-3">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 transition hover:border-brand-200">
                    <input
                      type="checkbox"
                      checked={insuranceSelected}
                      onChange={(event) =>
                        setInsuranceSelected(event.target.checked)
                      }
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
                        按实际租赁总时长计算，每满或不足 24 小时按 1 天。
                      </span>
                    </span>
                  </label>
                </div>

                {formError ? <p className="mt-3 text-sm text-danger">{formError}</p> : null}
              </section>

              <div className="flex justify-between gap-3">
                <Button variant="secondary" onClick={() => goToStep(1)}>
                  上一步
                </Button>
                <Button
                  onClick={handleNextFromStepTwo}
                  disabled={!activeOption || !quote}
                  iconRight={<ArrowRight size={16} />}
                >
                  下一步：确认申请
                </Button>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <section className="surface-card p-5 sm:p-6">
                <div>
                  <p className="text-xs font-medium text-brand-700">STEP 03</p>
                  <h2 className="mt-1 text-lg font-semibold text-ink">确认预约申请</h2>
                  <p className="mt-1 text-xs text-ink-3">
                    提交后等待车主接受。车主接受后你才可以在 15 分钟内完成支付。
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
                    placeholder="用于交接联系"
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
                    <span className="text-ink-3">预约时间</span>
                    <span className="text-right text-ink">{timeLabel}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">实际时长</span>
                    <span className="text-ink">{durationLabel}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">套餐组合</span>
                    <span className="max-w-[70%] text-right text-ink">
                      {activeOption ? describeOption(activeOption) : '未选择'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">交接方式</span>
                    <span className="max-w-[70%] text-right text-ink">
                      车主接受并支付后，双方自行约定线下交接地点与时间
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
                {!activeOption || !quote ? (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-warning">
                    套餐方案未选择或已失效，请返回上一步重新选择。
                    <Button
                      className="mt-2"
                      variant="secondary"
                      size="sm"
                      onClick={() => goToStep(2)}
                    >
                      返回选择套餐
                    </Button>
                  </div>
                ) : null}

                {!currentUser ? (
                  <div className="mt-5 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
                    <p className="text-sm font-medium text-brand-900">登录后即可提交预约申请</p>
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
                    disabled={!activeOption || !quote}
                    iconRight={<ArrowRight size={17} />}
                  >
                    提交预约申请
                  </Button>
                )}

                <Button
                  className="mt-3"
                  variant="ghost"
                  fullWidth
                  onClick={() => goToStep(2)}
                >
                  返回修改套餐方案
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
                <p className="mt-1 text-xs text-ink-3">{timeLabel}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-3">
                  <Clock3 size={12} />
                  {durationLabel}
                </p>
              </div>
            </div>

            <div className="mt-4">
              {quote ? (
                <PriceBreakdown quote={quote} />
              ) : (
                <EmptyState
                  title={activeOption ? '正在计算报价' : '请先选择套餐组合'}
                  description={
                    activeOption
                      ? '费用会随套餐与保险实时更新。'
                      : '选择套餐后展示完整费用明细。'
                  }
                />
              )}
            </div>
          </div>

          {step === 1 ? (
            <Button
              className="mt-4"
              fullWidth
              onClick={handleNextFromStepOne}
              disabled={!windowValidation?.valid || !availability?.available}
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
              disabled={!activeOption || !quote}
              iconRight={<ArrowRight size={16} />}
            >
              去确认申请
            </Button>
          ) : null}
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-ink-3">
            <Check size={12} className="mt-0.5 shrink-0 text-brand-600" />
            费用明细由系统实时计算；申请提交后不会立即占用车辆时间段。
          </p>
        </aside>
      </div>
    </Container>
  )
}
