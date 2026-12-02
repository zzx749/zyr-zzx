import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BadgeCheck, Clock3, ShieldCheck } from 'lucide-react'
import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'

export function OwnerVerificationPage() {
  const { state, currentUser, submitOwnerVerification, switchIdentity } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [campusId, setCampusId] = useState(currentUser?.campusId ?? state.campuses[0]?.id ?? '')
  const verification = currentUser?.ownerVerification

  if (!currentUser) return null

  const handleSubmit = () => {
    const result = submitOwnerVerification({ campusId })
    toast({
      title: result.ok ? '车主认证已提交' : '提交失败',
      description: result.ok ? '运营人员审核通过后即可发布车辆。' : result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handleSwitch = () => {
    const result = switchIdentity('OWNER')
    if (result.ok) {
      toast({ title: '已切换为车主身份', tone: 'success' })
      navigate('/owner')
    } else {
      toast({ title: result.message ?? '切换失败', tone: 'error' })
    }
  }

  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Owner verification"
        title="车主认证"
        description="完成车主认证后，可以切换车主身份，发布车辆并管理出租订单。"
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">认证资料</h2>
              <p className="mt-1 text-xs leading-6 text-ink-3">
                选择所属校园，运营人员会核验你的车主身份与车辆归属。
              </p>
            </div>
            <Badge
              tone={
                verification?.status === 'APPROVED'
                  ? 'success'
                  : verification?.status === 'PENDING'
                    ? 'warning'
                    : verification?.status === 'REJECTED'
                      ? 'danger'
                      : 'neutral'
              }
            >
              {verification?.status === 'APPROVED'
                ? '已认证'
                : verification?.status === 'PENDING'
                  ? '审核中'
                  : verification?.status === 'REJECTED'
                    ? '已驳回'
                    : '未认证'}
            </Badge>
          </div>

          {verification?.status === 'APPROVED' ? (
            <div className="mt-6 rounded-2xl bg-brand-50 p-5">
              <div className="flex items-center gap-2 text-brand-800">
                <BadgeCheck size={18} />
                <p className="text-sm font-medium">车主认证已通过</p>
              </div>
              <p className="mt-2 text-xs leading-6 text-brand-900/70">
                所属校园：{state.campuses.find((item) => item.id === verification.campusId)?.name}
              </p>
              <Button className="mt-4" size="sm" onClick={handleSwitch}>
                切换到车主身份
              </Button>
            </div>
          ) : verification?.status === 'PENDING' ? (
            <div className="mt-6 rounded-2xl bg-amber-50 p-5 text-sm leading-7 text-warning">
              <p className="flex items-center gap-2 font-medium">
                <Clock3 size={16} />
                认证审核中
              </p>
              <p className="mt-2 text-xs">
                提交时间：{verification.submittedAt ? new Date(verification.submittedAt).toLocaleString('zh-CN') : '-'}
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {verification?.status === 'REJECTED' ? (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-xs leading-6 text-danger">
                  上次认证被驳回：{verification.reason ?? '资料不完整'}
                </p>
              ) : null}
              <Select
                label="所属校园"
                value={campusId}
                onChange={(event) => setCampusId(event.target.value)}
                options={state.campuses
                  .filter((campus) => campus.status === 'ACTIVE')
                  .map((campus) => ({ value: campus.id, label: campus.name }))}
              />
              <div className="rounded-xl border border-dashed border-line-strong bg-warm-50 p-4 text-xs leading-6 text-ink-2">
                演示环境不要求上传真实身份证件。正式上线时将补充身份资料上传与人脸核验。
              </div>
              <Button onClick={handleSubmit} iconLeft={<ShieldCheck size={15} />}>
                提交车主认证
              </Button>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-brand-800 p-6 text-white">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">
            Owner rules
          </p>
          <h2 className="mt-3 text-2xl font-semibold">发布车辆前，你需要知道</h2>
          <ul className="mt-5 space-y-3 text-sm leading-7 text-white/65">
            <li>· 车辆必须归属所属校园，并经过运营审核。</li>
            <li>· 车辆照片、续航、电池与价格信息必须真实。</li>
            <li>· 平台按订单金额收取演示佣金，车主收益单独结算。</li>
            <li>· 车主不能自行修改支付、退款与结算结果。</li>
          </ul>
        </section>
      </div>
    </div>
  )
}
