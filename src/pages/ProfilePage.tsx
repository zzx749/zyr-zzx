import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, RotateCcw, Save } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'

export function ProfilePage() {
  const { currentUser, updateProfile, resetDemoData, logout } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(currentUser?.name ?? '')
  const [email, setEmail] = useState(currentUser?.email ?? '')
  const [error, setError] = useState('')
  const [resetOpen, setResetOpen] = useState(false)

  if (!currentUser) return null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = updateProfile({ name, email })
    if (!result.ok) {
      setError(result.message ?? '保存失败')
      return
    }
    setError('')
    toast({ title: '个人资料已保存', tone: 'success' })
  }

  const handleReset = () => {
    resetDemoData()
    setResetOpen(false)
    toast({
      title: '演示数据已重置',
      description: '已恢复初始账号、订单、优惠券与收藏。',
      tone: 'info',
    })
    navigate('/', { replace: true })
  }

  const handleLogout = () => {
    logout()
    toast({ title: '已退出登录', tone: 'info' })
    navigate('/login', { replace: true })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Profile
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">个人资料</h1>
          <p className="mt-1 text-xs text-ink-3">
            手机号用于订单与取车核验，当前演示环境不可修改。
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={handleLogout} iconLeft={<LogOut size={14} />}>
          退出登录
        </Button>
      </div>

      <section className="surface-card p-5 sm:p-6">
        <div className="flex items-center gap-4 border-b border-line pb-5">
          <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-xl font-semibold text-brand-700">
            {currentUser.name.slice(0, 1)}
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">{currentUser.name}</p>
            <p className="mt-0.5 text-xs text-ink-3">
              {currentUser.phone} · 注册于{' '}
              {new Date(currentUser.createdAt).toLocaleDateString('zh-CN')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 max-w-xl space-y-4" noValidate>
          <Input
            label="姓名"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="请输入姓名"
            required
          />
          <Input
            label="手机号"
            value={currentUser.phone}
            disabled
            hint="演示环境不支持修改手机号。"
          />
          <Input
            label="邮箱（选填）"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="用于接收订单信息"
          />
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          <Button type="submit" iconLeft={<Save size={15} />}>
            保存资料
          </Button>
        </form>
      </section>

      <section className="surface-card p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink">演示工具</h2>
        <p className="mt-1 text-xs leading-6 text-ink-3">
          重置会恢复初始演示账号、订单、优惠券、收藏与预约占用。当前登录状态会退出。
        </p>
        <Button
          className="mt-4"
          variant="danger"
          size="sm"
          onClick={() => setResetOpen(true)}
          iconLeft={<RotateCcw size={14} />}
        >
          重置演示数据
        </Button>
      </section>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="重置演示数据？"
        description="这会覆盖当前浏览器中的所有模拟账号、订单与收藏，操作不可撤销。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              取消
            </Button>
            <Button variant="danger" onClick={handleReset}>
              确认重置
            </Button>
          </>
        }
      >
        <p className="text-sm leading-7 text-ink-2">
          重置后将恢复到种子数据，并退出当前登录。适合重新体验完整租车流程。
        </p>
      </Modal>
    </div>
  )
}
