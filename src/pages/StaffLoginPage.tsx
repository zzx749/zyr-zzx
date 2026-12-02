import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LockKeyhole, Phone, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'

const demoAccounts = [
  {
    role: '校园运营人员',
    scope: '授权校园',
    phone: '13900000001',
    password: 'operator123',
    hint: '审核本校用户与车辆、处理订单和纠纷',
  },
  {
    role: '平台超级管理员',
    scope: '全平台',
    phone: '13900000000',
    password: 'admin1234',
    hint: '管理校园、人员、财务、结算和平台规则',
  },
]

export function StaffLoginPage() {
  const { currentUser, login } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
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
    <div className="min-h-dvh bg-ink px-4 py-8 text-white sm:px-6">
      <Container className="flex min-h-[calc(100dvh-4rem)] flex-col justify-center">
        <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-white text-ink shadow-float lg:grid-cols-[0.95fr_1.05fr]">
          <div className="bg-brand-800 p-8 text-white sm:p-10">
            <div className="[&_span]:text-white">
              <Logo />
            </div>
            <BadgeLike>CAMPUS MANAGEMENT</BadgeLike>
            <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-4xl">
              绿行管理平台
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-white/60">
              统一管理校园用户、车辆、租赁订单、财务结算及平台运营。
            </p>

            <div className="mt-8 space-y-3">
              {demoAccounts.map((account) => (
                <div key={account.phone} className="rounded-2xl bg-white/8 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-white">{account.role}</p>
                    <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] text-white/60">
                      {account.scope}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-white/45">
                    {account.hint}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span className="num text-white/85">{account.phone}</span>
                    <span className="num text-white/45">{account.password}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => fillAccount(account)}
                    className="mt-3 rounded-control bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-white/15"
                  >
                    填入该账号
                  </button>
                </div>
              ))}
            </div>

            <Link
              to="/"
              className="mt-7 inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white"
            >
              <ArrowLeft size={13} />
              返回用户端
            </Link>
          </div>

          <div className="p-6 sm:p-10">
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

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Input
                label="手机号 / 账号"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="请输入管理端账号"
                leadingIcon={<Phone size={16} />}
              />
              <Input
                label="密码"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="请输入密码"
                leadingIcon={<LockKeyhole size={16} />}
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

            <div className="mt-6 flex flex-wrap justify-center gap-4 border-t border-line pt-4 text-xs text-ink-3">
              <Link to="/login" className="font-medium text-brand-700 hover:underline">
                用户端登录
              </Link>
              <Link to="/" className="hover:text-brand-700">
                返回用户端首页
              </Link>
            </div>

            <p className="mt-4 text-center text-[11px] leading-5 text-ink-3">
              运营人员只能访问授权校园；超级管理员拥有全平台权限。账号角色由登录账号决定，不能在前端切换。
            </p>
          </div>
        </div>
      </Container>
    </div>
  )
}

function BadgeLike({ children }: { children: ReactNode }) {
  return (
    <span className="mt-5 inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-white/70">
      {children}
    </span>
  )
}
