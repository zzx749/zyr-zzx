import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ticket } from 'lucide-react'
import { CouponCard } from '@/components/coupon/CouponCard'
import { Badge } from '@/components/ui/Badge'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { isCouponCurrentlyValid } from '@/domain/coupon'
import type { Coupon, UserCoupon } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

type CouponTab = 'CENTER' | 'MINE'

const userCouponStatusLabel: Record<UserCoupon['status'], string> = {
  AVAILABLE: '可用',
  LOCKED: '待支付锁定',
  USED: '已使用',
  EXPIRED: '已过期',
}

export function CouponsPage() {
  const {
    state,
    currentUser,
    claimCoupon,
  } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const now = useMemo(() => new Date(), [])
  const [tab, setTab] = useState<CouponTab>('CENTER')

  const activeCoupons = state.coupons.filter((coupon) =>
    isCouponCurrentlyValid(coupon, now),
  )

  const myCoupons = currentUser
    ? state.userCoupons
        .filter((userCoupon) => userCoupon.userId === currentUser.id)
        .map((userCoupon) => ({
          userCoupon,
          coupon: state.coupons.find(
            (coupon) => coupon.id === userCoupon.couponId,
          ),
        }))
        .filter(
          (item): item is { userCoupon: UserCoupon; coupon: Coupon } =>
            Boolean(item.coupon),
        )
    : []

  const handleClaim = (coupon: Coupon) => {
    if (!currentUser) {
      navigate('/login?redirect=%2Fcoupons')
      return
    }
    const result = claimCoupon(coupon.id)
    toast({
      title: result.ok ? '优惠券已领取' : '领取失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <Container className="py-10 sm:py-14">
      <div className="border-b border-line pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
          Coupon center
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          优惠券中心
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-2">
          优惠券只抵扣租金，不抵押金、保险与异地还车费。每单限用一张，取消订单后未过期的券会退回。
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <Tabs
          items={[
            { value: 'CENTER', label: '领券中心', count: activeCoupons.length },
            {
              value: 'MINE',
              label: '我的优惠券',
              count: myCoupons.length,
              disabled: !currentUser,
            },
          ]}
          value={tab}
          onChange={(value) => setTab(value as CouponTab)}
        />
        <Badge tone="outline" icon={<Ticket size={12} />}>
          {currentUser ? `当前账号：${currentUser.name}` : '登录后可领取'}
        </Badge>
      </div>

      {tab === 'CENTER' ? (
        activeCoupons.length > 0 ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {activeCoupons.map((coupon) => {
              const userCoupon = currentUser
                ? state.userCoupons.find(
                    (item) =>
                      item.userId === currentUser.id &&
                      item.couponId === coupon.id,
                  )
                : undefined

              return (
                <CouponCard
                  key={coupon.id}
                  coupon={coupon}
                  statusLabel={
                    userCoupon ? userCouponStatusLabel[userCoupon.status] : '可领取'
                  }
                  actionLabel={
                    userCoupon
                      ? undefined
                      : currentUser
                        ? '立即领取'
                        : '登录后领取'
                  }
                  onAction={userCoupon ? undefined : handleClaim}
                  disabled={Boolean(userCoupon)}
                />
              )
            })}
          </div>
        ) : (
          <EmptyState
            className="mt-6"
            title="暂时没有可领取的优惠券"
            description="新活动上线后会展示在这里。"
          />
        )
      ) : (
        <div className="mt-6">
          {myCoupons.length > 0 ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {myCoupons.map(({ coupon, userCoupon }) => (
                <CouponCard
                  key={userCoupon.id}
                  coupon={coupon}
                  statusLabel={userCouponStatusLabel[userCoupon.status]}
                  actionLabel={
                    userCoupon.status === 'AVAILABLE' ? '去使用' : undefined
                  }
                  onAction={
                    userCoupon.status === 'AVAILABLE'
                      ? () => navigate('/bikes')
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="还没有领取优惠券"
              description="去领券中心看看，第一次租车可以先省一点。"
              action={
                <button
                  type="button"
                  onClick={() => setTab('CENTER')}
                  className="rounded-control bg-brand-600 px-4 py-2 text-sm font-medium text-white"
                >
                  去领券
                </button>
              }
            />
          )}
        </div>
      )}
    </Container>
  )
}
