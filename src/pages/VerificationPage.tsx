import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeCheck, GraduationCap, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'

const statusText = {
  UNSUBMITTED: '未提交',
  PENDING: '审核中',
  APPROVED: '已通过',
  REJECTED: '已驳回',
}

export function VerificationPage() {
  usePageMeta({"title":"身份认证｜绿行 GreenRide","description":"提交学生认证与车主认证，查看审核状态。"})
  const {
    state,
    currentUser,
    submitStudentVerification,
    submitOwnerVerification,
    switchIdentity,
  } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [studentNo, setStudentNo] = useState(currentUser?.studentVerification.studentNo ?? '')
  const [studentCampus, setStudentCampus] = useState(currentUser?.campusId ?? state.campuses[0]?.id ?? '')
  const [ownerCampus, setOwnerCampus] = useState(currentUser?.ownerVerification.campusId ?? currentUser?.campusId ?? state.campuses[0]?.id ?? '')

  if (!currentUser) return null

  const submitStudent = () => {
    const result = submitStudentVerification({ studentNo, campusId: studentCampus })
    toast({
      title: result.ok ? '学生认证已提交' : '提交失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const submitOwner = () => {
    const result = submitOwnerVerification({ campusId: ownerCampus })
    toast({
      title: result.ok ? '车主认证已提交' : '提交失败',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const openOwner = () => {
    const result = switchIdentity('OWNER')
    if (!result.ok) {
      toast({ title: result.message ?? '切换失败', tone: 'error' })
      return
    }
    navigate('/owner')
  }

  return (
    <Container className="py-10 sm:py-14">
      <div className="border-b border-line pb-8">
        <p className="text-sm font-medium text-brand-700">
          身份认证
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          身份认证
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-2">
          学生认证用于校园租赁资格，车主认证用于发布车辆。同一个账号可以同时拥有租客和车主身份。
        </p>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <GraduationCap size={18} className="text-brand-600" />
              <h2 className="text-sm font-semibold text-ink">学生身份认证</h2>
            </div>
            <Badge tone={currentUser.studentVerification.status === 'APPROVED' ? 'success' : currentUser.studentVerification.status === 'PENDING' ? 'warning' : 'neutral'}>
              {statusText[currentUser.studentVerification.status]}
            </Badge>
          </div>
          {currentUser.studentVerification.status === 'APPROVED' ? (
            <p className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-xs leading-6 text-brand-900/75">
              已认证学号 {currentUser.studentVerification.studentNo}，所属校园{' '}
              {state.campuses.find((campus) => campus.id === currentUser.studentVerification.campusId)?.name}。
            </p>
          ) : currentUser.studentVerification.status === 'PENDING' ? (
            <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-6 text-warning">
              认证资料已提交，等待运营审核。
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {currentUser.studentVerification.status === 'REJECTED' ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-danger">
                  驳回原因：{currentUser.studentVerification.reason ?? '资料不完整'}
                </p>
              ) : null}
              <Input label="学号" value={studentNo} onChange={(event) => setStudentNo(event.target.value)} />
              <Select
                label="所属校园"
                value={studentCampus}
                onChange={(event) => setStudentCampus(event.target.value)}
                options={state.campuses.filter((campus) => campus.status === 'ACTIVE').map((campus) => ({ value: campus.id, label: campus.name }))}
              />
              <Button onClick={submitStudent}>提交学生认证</Button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-brand-600" />
              <h2 className="text-sm font-semibold text-ink">车主身份认证</h2>
            </div>
            <Badge tone={currentUser.ownerVerification.status === 'APPROVED' ? 'success' : currentUser.ownerVerification.status === 'PENDING' ? 'warning' : 'neutral'}>
              {statusText[currentUser.ownerVerification.status]}
            </Badge>
          </div>
          {currentUser.ownerVerification.status === 'APPROVED' ? (
            <div className="mt-5 rounded-xl bg-brand-50 p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-brand-900">
                <BadgeCheck size={16} />
                车主认证已通过
              </p>
              <p className="mt-1 text-xs text-brand-900/70">
                可以切换到车主身份，发布车辆并管理出租订单。
              </p>
              <Button size="sm" className="mt-3" onClick={openOwner}>
                进入车主中心
              </Button>
            </div>
          ) : currentUser.ownerVerification.status === 'PENDING' ? (
            <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-6 text-warning">
              车主认证审核中，请等待运营处理。
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {currentUser.ownerVerification.status === 'REJECTED' ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-danger">
                  驳回原因：{currentUser.ownerVerification.reason ?? '资料不完整'}
                </p>
              ) : null}
              <Select
                label="车辆所属校园"
                value={ownerCampus}
                onChange={(event) => setOwnerCampus(event.target.value)}
                options={state.campuses.filter((campus) => campus.status === 'ACTIVE').map((campus) => ({ value: campus.id, label: campus.name }))}
              />
              <Button onClick={submitOwner}>提交车主认证</Button>
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4">
        <p className="text-xs text-ink-2">认证审核由所属校园运营人员处理。你可以在消息中心查看审核结果。</p>
        <Link to="/messages" className="text-xs font-medium text-brand-700 hover:underline">查看消息</Link>
      </div>
    </Container>
  )
}
