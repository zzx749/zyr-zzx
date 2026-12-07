import { Link } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateTime } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'

const typeLabel = {
  ORDER: '订单',
  PAYMENT: '支付',
  PICKUP: '取车',
  RETURN: '还车',
  REFUND: '退款',
  SYSTEM: '系统',
  OWNER: '车主',
}

export function MessagesPage({ embedded = false }: { embedded?: boolean }) {
  usePageMeta({"title":"消息中心｜绿行 GreenRide","description":"查看订单、认证、交接与平台公告。"})
  const { state, currentUser, markMessageRead } = useAppData()
  if (!currentUser) return null
  const messages = state.messages
    .filter((message) => message.userId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const unread = messages.filter((message) => !message.read).length

  const content = (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div>
          <p className="text-sm font-medium text-brand-700">
            消息通知
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">消息中心</h1>
          <p className="mt-1 text-xs text-ink-3">订单、支付、取还车、退款与平台通知。</p>
        </div>
        <Badge tone={unread > 0 ? 'warning' : 'neutral'} icon={<Bell size={12} />}>
          {unread} 条未读
        </Badge>
      </div>

      {messages.length === 0 ? (
        <EmptyState title="暂无消息" description="订单和审核状态变化会出现在这里。" />
      ) : (
        <div className="space-y-3">
          {messages.map((message) => (
            <article
              key={message.id}
              className={`rounded-2xl border p-5 ${message.read ? 'border-line bg-white' : 'border-brand-100 bg-brand-50/40'}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="outline">{typeLabel[message.type]}</Badge>
                    {!message.read ? <Badge tone="warning">未读</Badge> : null}
                  </div>
                  <h2 className="mt-2 text-sm font-semibold text-ink">{message.title}</h2>
                  <p className="mt-1 text-xs leading-6 text-ink-2">{message.content}</p>
                  <p className="mt-2 text-xs text-ink-3">{formatDateTime(message.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!message.read ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markMessageRead(message.id)}
                      iconLeft={<CheckCheck size={14} />}
                    >
                      标为已读
                    </Button>
                  ) : null}
                  {message.link ? (
                    <Link
                      to={message.link}
                      className="inline-flex h-9 items-center rounded-control border border-line bg-white px-3 text-sm font-medium text-brand-700 hover:border-brand-200"
                    >
                      查看
                    </Link>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )

  if (embedded) return content
  return <Container className="py-10 sm:py-14">{content}</Container>
}
