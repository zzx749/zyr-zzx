import { useMemo, useState } from 'react'
import { Search, ShieldCheck } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import type { User } from '@/domain/types'
import { useAppData } from '@/features/appData/AppDataContext'

type ReviewTarget = { userId: string; type: 'student' | 'owner'; name: string }

const statusLabel = {
  UNSUBMITTED: '未提交',
  PENDING: '待审核',
  APPROVED: '已通过',
  REJECTED: '已驳回',
}

export function OpsUsersPage() {
  const { state, currentUser, reviewVerification } = useAppData()
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState<ReviewTarget | null>(null)
  const [reason, setReason] = useState('资料不完整')

  if (!currentUser) return null
  const campusId = currentUser.roles.includes('ADMIN') ? undefined : currentUser.campusId
  const users = useMemo(
    () =>
      state.users.filter(
        (user) =>
          user.roles.includes('TENANT') &&
          (!campusId || user.campusId === campusId) &&
          (!query.trim() || user.name.includes(query) || user.phone.includes(query)),
      ),
    [campusId, query, state.users],
  )

  const handleReview = (approve: boolean) => {
    if (!target) return
    const result = reviewVerification(target.userId, target.type, approve, reason)
    setTarget(null)
    toast({
      title: result.ok ? (approve ? '认证已通过' : '认证已驳回') : '操作失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="User management"
        title="用户管理"
        description="审核学生认证与车主认证，处理违规用户。只能查看授权校园内的用户。"
        actions={<Badge tone="brand" icon={<ShieldCheck size={12} />}>{users.length} 位用户</Badge>}
      />

      <div className="relative max-w-sm">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索姓名或手机号"
          className="h-10 w-full rounded-control border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="hidden grid-cols-[1.2fr_1fr_1fr_0.8fr] gap-4 border-b border-line bg-warm-50 px-5 py-3 text-[11px] font-medium text-ink-3 lg:grid">
          <span>用户</span>
          <span>学生认证</span>
          <span>车主认证</span>
          <span className="text-right">操作</span>
        </div>
        {users.map((user) => (
          <div key={user.id} className="grid gap-4 border-b border-line px-5 py-4 last:border-0 lg:grid-cols-[1.2fr_1fr_1fr_0.8fr] lg:items-center">
            <div>
              <p className="text-sm font-medium text-ink">{user.name}</p>
              <p className="mt-0.5 text-xs text-ink-3">
                {user.phone} · {state.campuses.find((campus) => campus.id === user.campusId)?.name}
              </p>
              <div className="mt-1 flex gap-1">
                {user.roles.map((role) => (
                  <Badge key={role} tone="outline">{role}</Badge>
                ))}
              </div>
            </div>
            <VerificationCell
              user={user}
              type="student"
              onReview={() => setTarget({ userId: user.id, type: 'student', name: user.name })}
            />
            <VerificationCell
              user={user}
              type="owner"
              onReview={() => setTarget({ userId: user.id, type: 'owner', name: user.name })}
            />
            <div className="text-left lg:text-right">
              <p className="text-[11px] text-ink-3">
                注册 {new Date(user.createdAt).toLocaleDateString('zh-CN')}
              </p>
            </div>
          </div>
        ))}
        {users.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-3">没有匹配的用户</p>
        ) : null}
      </div>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title="审核认证"
        description={target ? `用户：${target.name}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>取消</Button>
            <Button variant="danger" onClick={() => handleReview(false)}>驳回</Button>
            <Button onClick={() => handleReview(true)}>通过审核</Button>
          </>
        }
      >
        <Input
          label="驳回原因（驳回时填写）"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="例如：学生证照片不清晰"
        />
        <p className="mt-3 text-xs leading-6 text-ink-3">
          审核结果会写入操作日志，并通知对应用户。
        </p>
      </Modal>
    </div>
  )
}

function VerificationCell({
  user,
  type,
  onReview,
}: {
  user: User
  type: 'student' | 'owner'
  onReview: () => void
}) {
  const verification = type === 'student' ? user.studentVerification : user.ownerVerification
  return (
    <div>
      <Badge
        tone={
          verification.status === 'APPROVED'
            ? 'success'
            : verification.status === 'PENDING'
              ? 'warning'
              : verification.status === 'REJECTED'
                ? 'danger'
                : 'neutral'
        }
      >
        {statusLabel[verification.status]}
      </Badge>
      {verification.status === 'PENDING' ? (
        <button
          type="button"
          onClick={onReview}
          className="ml-2 text-xs font-medium text-brand-700 hover:underline"
        >
          审核
        </button>
      ) : null}
    </div>
  )
}
