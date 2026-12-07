import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Eye,
  EyeOff,
  LockKeyhole,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'

const demoAccounts = [
  {
    role: '校园运营人员',
    short: '校园运营',
    scope: '授权校园',
    phone: '13900000001',
    password: 'operator123',
    hint: '审核本校用户与车辆，处理租赁订单和纠纷',
    icon: Building2,
  },
  {
    role: '平台超级管理员',
    short: '超级管理员',
    scope: '全平台',
    phone: '13900000000',
    password: 'admin1234',
    hint: '管理校园、人员、财务结算与平台规则',
    icon: ShieldCheck,
  },
]

export function StaffLoginPage() {
  usePageMeta({"title":"管理端登录｜绿行 GreenRide","description":"校园运营与平台管理员统一登录。"})
  const { currentUser, login } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (currentUser?.roles.includes('ADMIN')) {
    return <Navigate to="/admin" replace />
  }
  if (currentUser?.roles.includes('OPERATOR')) {
    return <Navigate to="/ops" replace />
  }

  const fillAccount = (account: (typeof demoAccounts)[number]) => {
    setPhone(account.phone)
    setPassword(account.password)
    setError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    const result = await login(phone, password)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.message ?? '登录失败')
      return
    }

    if (result.role !== 'ADMIN' && result.role !== 'OPERATOR') {
      setError('该账号不是管理端账号，请使用用户端登录。')
      return
    }

    toast({ title: '登录成功', tone: 'success' })
    navigate(result.role === 'ADMIN' ? '/admin' : '/ops', { replace: true })
  }

  return (
    <Container className="py-12 sm:py-20">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-[0.95fr_1.05fr]">
        {/* 品牌展示区 */}
        <aside className="hidden bg-brand-800 p-10 text-white lg:flex lg:flex-col">
          <Logo tone="light" />

          <span className="mt-6 inline-flex w-fit items-center rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-white/65">
            校园管理
          </span>

          <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">
            绿行管理平台
          </h1>
          <p className="mt-3 max-w-md text-sm leading-7 text-white/60">
            面向校园运营团队的一站式管理工作台，统一处理用户审核、车辆管理与租赁订单履约。
          </p>

          <div className="mt-5">
            <p className="text-xs font-medium text-white/45">
              账号角色
            </p>
            <div className="mt-2.5 space-y-2.5">
              {demoAccounts.map(({ role, scope, hint, icon: Icon }) => (
                <div key={role} className="flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/75">
                    <Icon size={16} strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-white">{role}</p>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs leading-4 text-white/55">
                        {scope}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-white/50">
                      {hint}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto pt-5">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-white/50">
                  演示账号
                </p>
                <span className="text-xs text-white/30">点击填入</span>
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {demoAccounts.map((account) => (
                  <button
                    key={account.phone}
                    type="button"
                    onClick={() => fillAccount(account)}
                    title={`${account.phone} / ${account.password}`}
                    className="group flex items-center justify-between gap-1 rounded-lg bg-white/5 px-2 py-1.5 text-left transition hover:bg-white/10"
                  >
                    <span className="truncate text-xs font-medium text-white/70 transition group-hover:text-white">
                      {account.short}
                    </span>
                    <span className="num shrink-0 text-xs text-white/35">
                      {account.phone}
                    </span>
                    <ArrowUpRight
                      size={10}
                      className="shrink-0 text-white/25 transition group-hover:text-white/70"
                    />
                  </button>
                ))}
              </div>
            </div>

            <Link
              to={currentUser ? '/app' : '/'}
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-white/50 transition hover:text-white"
            >
              <ArrowLeft size={13} />
              返回用户端
            </Link>
          </div>
        </aside>

        {/* 登录表单区 */}
        <div className="flex flex-col p-6 sm:p-10">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-brand-700">
            <ShieldCheck size={15} />
            工作人员入口
          </div>
          <h2 className="mt-3 text-2xl font-semibold text-ink">管理端登录</h2>
          <p className="mt-2 text-sm leading-7 text-ink-2">
            校园运营人员与平台超级管理员统一登录，根据账号权限进入对应管理工作台。
          </p>

          {currentUser ? (
            <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-xs leading-6 text-brand-900/75">
              当前已登录用户端账号：{currentUser.name}。使用管理账号登录后，将切换为对应管理角色。
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <Input
              label="手机号 / 账号"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="请输入管理端账号"
              leadingIcon={<Phone size={16} />}
              autoComplete="username"
            />
            <Input
              label="密码"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
              leadingIcon={<LockKeyhole size={16} />}
              autoComplete="current-password"
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="rounded p-1 text-ink-3 hover:text-ink"
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />

            {error ? <p className="text-xs text-danger">{error}</p> : null}

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={submitting}
              iconRight={<ArrowRight size={16} />}
            >
              登录管理端
            </Button>
          </form>

          <div className="mt-5 rounded-xl bg-warm-50 p-3 lg:hidden">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-medium text-ink-2">演示账号</p>
              <span className="text-xs text-ink-3">点击填入</span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.phone}
                  type="button"
                  onClick={() => fillAccount(account)}
                  className="group flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2.5 text-left transition hover:border-brand-300"
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-ink">
                      {account.role}
                    </span>
                    <span className="num mt-0.5 block text-xs text-ink-3">
                      {account.phone}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={14}
                    className="shrink-0 text-ink-3 transition group-hover:text-brand-700"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-ink-3">
            <Link
              to={currentUser ? '/app' : '/'}
              className="inline-flex items-center gap-1.5 transition hover:text-brand-700"
            >
              <ArrowLeft size={13} />
              返回用户端首页
            </Link>
            <Link
              to="/login"
              className="font-medium text-brand-700 hover:underline"
            >
              用户端登录
            </Link>
          </div>

          <p className="mt-4 text-center text-xs leading-5 text-ink-3">
            运营人员仅可访问授权校园；超级管理员拥有全平台权限。账号角色由账号本身决定，不可在前端切换。
          </p>
        </div>
      </div>
    </Container>
  )
}
