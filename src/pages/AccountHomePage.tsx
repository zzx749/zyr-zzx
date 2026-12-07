import {
  ArrowRight,
  ClipboardList,
  Heart,
  LifeBuoy,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { OrderCard } from '@/components/order/OrderCard'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAppData } from '@/features/appData/AppDataContext'

const quickLinks = [
  {
    to: '/account/orders',
    icon: ClipboardList,
    title: '我的订单',
    description: '查看待支付、待取车、租赁中与历史订单。',
  },
  {
    to: '/messages',
    icon: MessageSquare,
    title: '消息中心',
    description: '查看订单、支付、取还车和审核通知。',
  },
  {
    to: '/verification',
    icon: ShieldCheck,
    title: '身份认证',
    description: '提交学生认证与车主认证，查看审核状态。',
  },
  {
    to: '/account/favorites',
    icon: Heart,
    title: '我的收藏',
    description: '把喜欢的车型收在一起，下次更快找到。',
  },
  {
    to: '/support',
    icon: LifeBuoy,
    title: '帮助与客服',
    description: '租车规则、常见问题和客服联系方式。',
  },
]

export function AccountHomePage() {
  const { currentUser, getUserOrders, state } = useAppData()
  const orders = getUserOrders()
  const activeOrders = orders.filter((order) => order.status === 'IN_USE')
  const favorites = currentUser
    ? state.favorites.filter((item) => item.userId === currentUser.id).length
    : 0
  const unreadMessages = currentUser
    ? state.messages.filter((item) => item.userId === currentUser.id && !item.read).length
    : 0

  if (!currentUser) return null

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-2xl font-semibold text-brand-700">
              {currentUser.name.slice(0, 1)}
            </span>
            <div>
              <p className="text-xs text-ink-3">欢迎回来</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold text-ink">{currentUser.name}</h1>
                <Badge tone="brand">普通会员</Badge>
              </div>
              <p className="mt-1 text-xs text-ink-3">
                {currentUser.phone} · 注册于{' '}
                {new Date(currentUser.createdAt).toLocaleDateString('zh-CN')}
              </p>
            </div>
          </div>
          <ButtonLink to="/bikes" variant="secondary" size="sm" iconRight={<ArrowRight size={14} />}>
            继续选车
          </ButtonLink>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: '全部订单', value: orders.length },
            { label: '租赁中', value: activeOrders.length },
            { label: '未读消息', value: unreadMessages },
            { label: '收藏车型', value: favorites },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-warm-50 p-4">
              <p className="num text-xl font-semibold text-ink">{item.value}</p>
              <p className="mt-1 text-xs text-ink-3">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {activeOrders.length > 0 ? (
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-brand-700">当前租赁</p>
              <h2 className="mt-1 text-lg font-semibold text-ink">正在使用的车辆</h2>
            </div>
            <Link to="/account/orders" className="text-xs font-medium text-brand-700 hover:underline">
              查看全部订单
            </Link>
          </div>
          <div className="space-y-3">
            {activeOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-brand-700">Recent orders</p>
            <h2 className="mt-1 text-lg font-semibold text-ink">最近订单</h2>
          </div>
          <Link to="/account/orders" className="text-xs font-medium text-brand-700 hover:underline">
            全部订单
          </Link>
        </div>
        {orders.length > 0 ? (
          <div className="space-y-3">
            {orders.slice(0, 3).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="还没有订单"
            description="选一辆车，开始你的第一段校园出行。"
            action={
              <ButtonLink to="/bikes" size="sm">
                去选车
              </ButtonLink>
            }
          />
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {quickLinks.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-2xl border border-line bg-white p-5 transition hover:border-brand-200 hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon size={17} />
                </span>
                <ArrowRight
                  size={15}
                  className="text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-brand-700"
                />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-6 text-ink-2">{item.description}</p>
            </Link>
          )
        })}
      </section>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
        <Badge tone="brand">演示环境</Badge>
        <p className="text-xs leading-6 text-brand-900/70">
          所有订单、支付与押金均为本地模拟。你可以使用“重置演示数据”恢复初始状态。
        </p>
      </div>
    </div>
  )
}
