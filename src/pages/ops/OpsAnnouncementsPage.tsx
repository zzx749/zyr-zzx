import { useState } from 'react'
import { Megaphone } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { formatDateTime } from '@/domain/dates'
import { useAppData } from '@/features/appData/AppDataContext'

export function OpsAnnouncementsPage() {
  const { state, currentUser, addAnnouncement } = useAppData()
  const { toast } = useToast()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [audience, setAudience] = useState<'ALL' | 'TENANT' | 'OWNER'>('ALL')
  const [targetCampus, setTargetCampus] = useState('ALL')
  if (!currentUser) return null
  const isAdmin = currentUser.roles.includes('ADMIN')
  const campusId = isAdmin ? undefined : currentUser.campusId
  const announcements = state.announcements.filter(
    (item) => !campusId || !item.campusId || item.campusId === campusId,
  )

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) {
      toast({ title: '请填写标题和内容', tone: 'error' })
      return
    }
    const result = addAnnouncement({
      title: title.trim(),
      content: content.trim(),
      campusId:
        isAdmin && targetCampus === 'ALL' ? undefined : isAdmin ? targetCampus : currentUser.campusId,
      audience,
    })
    if (!result.ok) {
      toast({ title: '发布失败', description: result.message, tone: 'error' })
      return
    }
    setTitle('')
    setContent('')
    toast({ title: '公告已发布', tone: 'success' })
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Campus messages"
        title="消息管理"
        description="发布校园公告与运营通知。当前版本公告保存在本地状态中。"
        actions={<Badge tone="brand" icon={<Megaphone size={12} />}>{announcements.length} 条公告</Badge>}
      />

      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-sm font-semibold text-ink">发布公告</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input label="标题" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Select
            label="通知对象"
            value={audience}
            onChange={(event) => setAudience(event.target.value as 'ALL' | 'TENANT' | 'OWNER')}
            options={[
              { value: 'ALL', label: '全部用户' },
              { value: 'TENANT', label: '租客' },
              { value: 'OWNER', label: '车主' },
            ]}
          />
          {isAdmin ? (
            <Select
              label="发布范围"
              value={targetCampus}
              onChange={(event) => setTargetCampus(event.target.value)}
              options={[
                { value: 'ALL', label: '全平台' },
                ...state.campuses
                  .filter((campus) => campus.status === 'ACTIVE')
                  .map((campus) => ({
                    value: campus.id,
                    label: campus.name,
                  })),
              ]}
            />
          ) : null}
        </div>
        <div className="mt-4">
          <label htmlFor="announcement-content" className="text-sm font-medium text-ink">内容</label>
          <textarea
            id="announcement-content"
            rows={3}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            className="mt-1.5 w-full rounded-control border border-line px-3.5 py-3 text-sm outline-none focus:border-brand-500"
          />
        </div>
        <Button className="mt-4" onClick={handleSubmit}>发布公告</Button>
      </section>

      <section className="space-y-3">
        {announcements.map((item) => (
          <article key={item.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
              <Badge tone="outline">{item.audience}</Badge>
            </div>
            <p className="mt-2 text-xs leading-6 text-ink-2">{item.content}</p>
            <p className="mt-2 text-[11px] text-ink-3">{formatDateTime(item.createdAt)}</p>
          </article>
        ))}
      </section>
    </div>
  )
}
