import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  KeyRound,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { BikeCard } from '@/components/bike/BikeCard'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Price } from '@/components/ui/Price'
import { useToast } from '@/components/ui/Toast'
import { formatDateRange, formatDateTime } from '@/domain/dates'
import type { BikeModel, Order, OrderStatus } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

const ACTIVE_STATUSES: OrderStatus[] = [
  'PENDING_OWNER_ACCEPTANCE',
  'PENDING_PAYMENT',
  'PENDING_CONFIRMATION',
  'AWAITING_PICKUP',
  'IN_USE',
  'RETURN_REQUESTED',
]

const OWNER_ACTIVE_STATUSES: OrderStatus[] = [
  'PENDING_PAYMENT',
  'AWAITING_PICKUP',
  'IN_USE',
  'RETURN_REQUESTED',
]

function greetingForHour(hour: number) {
  if (hour < 6) return '夜深了'
  if (hour < 12) return '早上好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

function orderSchedule(order: Order) {
  if (order.startAt && order.endAt) {
    return `${formatDateTime(order.startAt)} — ${formatDateTime(order.endAt)}`
  }
  return formatDateRange(order.startDate, order.endDate)
}

export function SystemHomePage() {
  const { state, currentUser, getUserOrders, isFavorite, toggleFavorite } =
    useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()

  const orders = getUserOrders()
  const activeOrders = orders.filter((order) =>
    ACTIVE_STATUSES.includes(order.status),
  )
  const pendingPaymentOrders = orders.filter(
    (order) => order.status === 'PENDING_PAYMENT',
  )
  const unreadMessages = state.messages.filter(
    (message) => message.userId === currentUser?.id && !message.read,
  )
  const favorites = state.favorites.filter(
    (favorite) => favorite.userId === currentUser?.id,
  )

  const ownerVehicles = state.bikes.filter(
    (bike) => bike.ownerId === currentUser?.id,
  )
  const ownerOrders = state.orders.filter(
    (order) => order.ownerId === currentUser?.id,
  )
  const ownerPendingOrders = ownerOrders.filter(
    (order) => order.status === 'PENDING_OWNER_ACCEPTANCE',
  )
  const ownerActiveOrders = ownerOrders.filter((order) =>
    OWNER_ACTIVE_STATUSES.includes(order.status),
  )

  const campusBikes = useMemo(
    () =>
      state.bikes
        .filter(
          (bike) =>
            bike.status === 'ACTIVE' &&
            bike.listingStatus === 'PUBLISHED' &&
            (!currentUser?.campusId || bike.campusId === currentUser.campusId),
        )
        .sort((a, b) => b.rating - a.rating || a.sortOrder - b.sortOrder)
        .slice(0, 4),
    [state.bikes, currentUser?.campusId],
  )

  const campus = state.campuses.find(
    (item) => item.id === currentUser?.campusId,
  )
  const isOwner = Boolean(currentUser?.roles.includes('OWNER'))
  const isAdmin = Boolean(currentUser?.roles.includes('ADMIN'))
  const isOperator = Boolean(currentUser?.roles.includes('OPERATOR'))

  const recentOrders = orders.slice(0, 4)
  const announcements = state.announcements
    .filter((announcement) => {
      if (announcement.campusId && announcement.campusId !== currentUser?.campusId) {
        return false
      }
      if (announcement.audience === 'ALL') return true
      return announcement.audience === currentUser?.activeIdentity
    })
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 3)

  if (!currentUser) return null

  const handleFavorite = (bike: BikeModel) => {
    const result = toggleFavorite(bike.id)
    if (result === 'auth-required') {
      toast({ title: '请先登录后收藏', tone: 'info' })
      navigate(`/login?redirect=${encodeURIComponent('/app')}`)
      return
    }
    toast({
      title: result === 'added' ? '已加入收藏' : '已取消收藏',
      description: bike.name,
      tone: 'success',
    })
  }

  const quickEntries = [
    {
      to: '/bikes',
      title: '找车租车',
      description: '浏览本校个人车源，按时间预约',
      icon: Bike,
      badge: undefined as string | undefined,
    },
    {
      to: '/account/orders',
      title: '我的订单',
      description: '查看预约、支付、续租与还车进度',
      icon: ClipboardList,
      badge: activeOrders.length ? `${activeOrders.length} 进行中` : undefined,
    },
    {
      to: '/owner',
      title: '我要出租',
      description: '发布车辆，处理预约与线下交接',
      icon: KeyRound,
      badge: ownerPendingOrders.length
        ? `${ownerPendingOrders.length} 待接受`
        : undefined,
    },
    {
      to: '/messages',
      title: '消息中心',
      description: '订单通知、平台公告与系统消息',
      icon: MessageSquare,
      badge: unreadMessages.length ? `${unreadMessages.length} 未读` : undefined,
    },
  ]

  const stats = [
    {
      label: '进行中订单',
      value: activeOrders.length,
      to: '/account/orders',
    },
    {
      label: '等待支付',
      value: pendingPaymentOrders.length,
      to: '/account/orders?status=PENDING_PAYMENT',
    },
    { label: '我的收藏', value: favorites.length, to: '/account/favorites' },
    { label: '未读消息', value: unreadMessages.length, to: '/messages' },
  ]

  return (
    <div className="pb-8">
      <section className="border-b border-line/70 bg-white/45">
        <Container className="py-8 sm:py-10">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
                <span>{greetingForHour(new Date().getHours())}，{currentUser.name}</span>
                <span className="size-1 rounded-full bg-line-strong" />
                <span>{campus?.name ?? '未绑定校园'}</span>
                <Badge tone="brand">
                  {currentUser.activeIdentity === 'OWNER' ? '车主身份' : '租客身份'}
                </Badge>
              </p>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                今天想从哪里出发？
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-ink-2">
                校园个人车源、预约申请、订单进度和线下交接，都在这里继续。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink to="/bikes" size="lg" iconRight={<ArrowRight size={16} />}>
                  找车租车
                </ButtonLink>
                <ButtonLink to="/account/orders" variant="secondary" size="lg">
                  查看我的订单
                </ButtonLink>
              </div>
            </div>

            <div className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-ink-3">当前账户</p>
                  <p className="mt-1.5 text-lg font-semibold text-ink">
                    {currentUser.name}
                  </p>
                  <p className="num mt-0.5 text-xs text-ink-3">
                    {currentUser.phone}
                  </p>
                </div>
                <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <ShieldCheck size={20} />
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-warm-50 px-3.5 py-3">
                  <p className="text-[11px] text-ink-3">学生认证</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ink">
                    <BadgeCheck
                      size={13}
                      className={
                        currentUser.studentVerification.status === 'APPROVED'
                          ? 'text-brand-600'
                          : 'text-ink-3'
                      }
                    />
                    {currentUser.studentVerification.status === 'APPROVED'
                      ? '已认证'
                      : currentUser.studentVerification.status === 'PENDING'
                        ? '审核中'
                        : currentUser.studentVerification.status === 'REJECTED'
                          ? '未通过'
                          : '未提交'}
                  </p>
                </div>
                <div className="rounded-xl bg-warm-50 px-3.5 py-3">
                  <p className="text-[11px] text-ink-3">车主认证</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ink">
                    <BadgeCheck
                      size={13}
                      className={
                        currentUser.ownerVerification.status === 'APPROVED'
                          ? 'text-brand-600'
                          : 'text-ink-3'
                      }
                    />
                    {currentUser.ownerVerification.status === 'APPROVED'
                      ? '已认证'
                      : currentUser.ownerVerification.status === 'PENDING'
                        ? '审核中'
                        : currentUser.ownerVerification.status === 'REJECTED'
                          ? '未通过'
                          : '未提交'}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to="/verification"
                  className="text-xs font-medium text-brand-700 hover:underline"
                >
                  查看身份认证
                </Link>
                <span className="text-xs text-line-strong">·</span>
                <Link
                  to="/account/profile"
                  className="text-xs font-medium text-brand-700 hover:underline"
                >
                  编辑个人资料
                </Link>
              </div>
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="rounded-2xl border border-line bg-white px-4 py-4 transition hover:border-brand-200"
              >
                <dt className="text-xs text-ink-3">{item.label}</dt>
                <dd className="num mt-1.5 text-2xl font-semibold text-ink">
                  {item.value}
                </dd>
              </Link>
            ))}
          </dl>
        </Container>
      </section>

      <Container className="pt-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickEntries.map((entry) => {
            const Icon = entry.icon
            return (
              <Link
                key={entry.to}
                to={entry.to}
                className="group rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon size={18} />
                  </span>
                  {entry.badge ? (
                    <Badge tone="brand">{entry.badge}</Badge>
                  ) : (
                    <ChevronRight
                      size={16}
                      className="text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-brand-700"
                    />
                  )}
                </div>
                <h2 className="mt-4 text-sm font-semibold text-ink">
                  {entry.title}
                </h2>
                <p className="mt-1.5 text-xs leading-6 text-ink-2">
                  {entry.description}
                </p>
              </Link>
            )
          })}
        </div>

        {(isAdmin || isOperator) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
            <div className="flex items-center gap-2 text-sm text-ink">
              <ShieldCheck size={16} className="text-brand-700" />
              你拥有管理端权限，可以进入对应的管理工作台。
            </div>
            <div className="flex flex-wrap gap-2">
              {isAdmin ? (
                <ButtonLink to="/admin" variant="secondary" size="sm">
                  管理后台
                </ButtonLink>
              ) : null}
              {isOperator ? (
                <ButtonLink to="/ops" variant="secondary" size="sm">
                  运营工作台
                </ButtonLink>
              ) : null}
            </div>
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
          <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ink">最近订单</h2>
                <p className="mt-1 text-xs text-ink-3">
                  预约、支付、取还车进度都在订单里。
                </p>
              </div>
              <Link
                to="/account/orders"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
              >
                全部订单
                <ArrowRight size={13} />
              </Link>
            </div>

            {recentOrders.length > 0 ? (
              <ul className="mt-4 divide-y divide-line">
                {recentOrders.map((order) => {
                  const bike = state.bikes.find(
                    (item) => item.id === order.bikeModelId,
                  )
                  return (
                    <li key={order.id}>
                      <Link
                        to={`/account/orders/${order.id}`}
                        className="flex items-center gap-4 py-4 transition hover:opacity-80"
                      >
                        <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-warm-50">
                          {bike ? (
                            <img
                              src={bike.coverImage}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Bike size={20} className="text-ink-3" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-ink">
                              {bike?.name ?? '车辆信息已更新'}
                            </p>
                            <OrderStatusBadge status={order.status} />
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-ink-3">
                            <CalendarDays size={12} />
                            {orderSchedule(order)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <Price
                            cents={order.quote.amountDueCents}
                            tone="brand"
                            className="text-sm"
                          />
                          <p className="mt-0.5 text-[11px] text-ink-3">
                            {order.orderNo}
                          </p>
                        </div>
                        <ChevronRight
                          size={15}
                          className="hidden shrink-0 text-ink-3 sm:block"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-line bg-warm-50/60 px-5 py-8 text-center">
                <Bike size={22} className="mx-auto text-ink-3" />
                <p className="mt-3 text-sm font-medium text-ink">还没有订单</p>
                <p className="mt-1 text-xs text-ink-3">
                  浏览本校车源，选择时间提交第一笔预约申请。
                </p>
                <ButtonLink to="/bikes" size="sm" className="mt-4">
                  去找车
                </ButtonLink>
              </div>
            )}
          </section>

          <div className="space-y-6">
            {isOwner ? (
              <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-ink">车主工作台</h2>
                    <p className="mt-1 text-xs text-ink-3">
                      你的车辆与出租订单。
                    </p>
                  </div>
                  <Link
                    to="/owner"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                  >
                    进入
                    <ArrowRight size={13} />
                  </Link>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    ['车辆', ownerVehicles.length, '/owner/vehicles'],
                    [
                      '已发布',
                      ownerVehicles.filter(
                        (bike) => bike.listingStatus === 'PUBLISHED',
                      ).length,
                      '/owner/listings',
                    ],
                    ['待接受', ownerPendingOrders.length, '/owner/orders'],
                  ].map(([label, value, to]) => (
                    <Link
                      key={String(label)}
                      to={String(to)}
                      className="rounded-xl bg-warm-50 px-3 py-3 text-center transition hover:bg-brand-50"
                    >
                      <dt className="text-[11px] text-ink-3">{label}</dt>
                      <dd className="num mt-1 text-xl font-semibold text-ink">
                        {value}
                      </dd>
                    </Link>
                  ))}
                </dl>
                {ownerActiveOrders.length > 0 ? (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-warning">
                    有 {ownerActiveOrders.length} 笔出租订单正在进行中。
                  </p>
                ) : null}
                <ButtonLink
                  to="/owner/vehicles/new"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  className="mt-4"
                  iconLeft={<Wallet size={14} />}
                >
                  发布新车辆
                </ButtonLink>
              </section>
            ) : (
              <section className="rounded-2xl bg-brand-800 p-6 text-white">
                <Sparkles size={20} className="text-white/60" />
                <h2 className="mt-3 text-lg font-semibold">让闲置车辆流动起来</h2>
                <p className="mt-2 text-xs leading-6 text-white/60">
                  完成车主认证后，可以发布自己的车辆、设置价格与可租时间，
                  并处理租客的预约申请。
                </p>
                <ButtonLink
                  to="/owner"
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  iconRight={<ArrowRight size={14} />}
                >
                  了解车主中心
                </ButtonLink>
              </section>
            )}

            <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
              <div className="flex items-end justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
                  <Megaphone size={17} className="text-brand-700" />
                  平台公告
                </h2>
                <Link
                  to="/messages"
                  className="text-xs font-medium text-brand-700 hover:underline"
                >
                  消息中心
                </Link>
              </div>
              {announcements.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {announcements.map((announcement) => (
                    <li
                      key={announcement.id}
                      className="rounded-xl bg-warm-50 px-3.5 py-3"
                    >
                      <p className="text-xs font-medium text-ink">
                        {announcement.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-ink-3">
                        {announcement.content}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-xl bg-warm-50 px-3.5 py-4 text-xs leading-6 text-ink-3">
                  当前没有新的平台公告。
                </p>
              )}
            </section>
          </div>
        </div>

        <section className="mt-10">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">本校热门车源</h2>
              <p className="mt-1 text-xs text-ink-3">
                来自{campus?.shortName ?? '本校'}个人车主的已发布车辆。
              </p>
            </div>
            <ButtonLink
              to="/bikes"
              variant="secondary"
              size="sm"
              iconRight={<ArrowRight size={14} />}
            >
              查看全部
            </ButtonLink>
          </div>
          {campusBikes.length > 0 ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {campusBikes.map((bike) => (
                <BikeCard
                  key={bike.id}
                  bike={bike}
                  detailHref={`/bikes/${bike.id}`}
                  isFavorite={isFavorite(bike.id)}
                  onToggleFavorite={handleFavorite}
                />
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-2xl border border-dashed border-line bg-white py-10 text-center text-sm text-ink-3">
              本校暂时没有已发布的个人车源，可以浏览全部车辆或成为第一位车主。
            </p>
          )}
        </section>
      </Container>
    </div>
  )
}
