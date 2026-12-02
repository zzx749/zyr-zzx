import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LockKeyhole, Phone, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'

type Portal = 'ops' | 'admin'

const copy = {
  ops: {
    eyebrow: 'Campus operations',
    title: '校园运营工作台',
    description: '审核校园用户与车辆、处理订单和纠纷、查看本校运营数据。',
    phone: '13900000001',
    password: 'operator123',
    demo: '东湖运营员',
  },
  admin: {
    eyebrow: 'Platform admin',
    title: '平台管理控制台',
    description: '管理校园、运营人员、权限、财务、结算与全平台规则。',
    phone: '13900000000',
    password: 'admin1234',
    demo: '平台管理员',
  },
}

export function StaffLoginPage({ portal }: { portal: Portal }) {
  const { currentUser, login } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const data = copy[portal]
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (currentUser?.roles.includes('ADMIN')) {
    return <Navigate to="/admin" replace />
  }
  if (portal === 'ops' && currentUser?.roles.includes('OPERATOR')) {
    return <Navigate to="/ops" replace />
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

    if (portal === 'admin' && result.role !== 'ADMIN') {
      setError('该账号没有平台管理权限。')
      return
    }
    if (portal === 'ops' && result.role !== 'OPERATOR' && result.role !== 'ADMIN') {
      setError('该账号没有校园运营权限。')
      return
    }

    toast({ title: '登录成功', tone: 'success' })
    navigate(portal === 'admin' ? '/admin' : '/ops', { replace: true })
  }

  return (
    <div className="min-h-dvh bg-ink px-4 py-8 text-white sm:px-6">
      <Container className="flex min-h-[calc(100dvh-4rem)] flex-col justify-center">
        <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-white text-ink shadow-float lg:grid-cols-[0.95fr_1.05fr]">
          <div className="bg-brand-800 p-8 text-white sm:p-10">
            <div className="[&_span]:text-white">
              <Logo />
            </div>
            <BadgeLike>{data.eyebrow}</BadgeLike>
            <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-4xl">
              {data.title}
            </h1>
            <p className="mt-4 text-sm leading-7 text-white/60">{data.description}</p>
            <div className="mt-8 rounded-2xl bg-white/8 p-5">
              <p className="text-xs text-white/50">演示账号 · {data.demo}</p>
              <p className="num mt-2 text-lg font-semibold">{data.phone}</p>
              <p className="num text-sm text-white/65">{data.password}</p>
              <button
                type="button"
                onClick={() => {
                  setPhone(data.phone)
                  setPassword(data.password)
                  setError('')
                }}
                className="mt-4 rounded-control bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/15"
              >
                填入演示账号
              </button>
            </div>
            <Link
              to="/"
              className="mt-8 inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white"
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
            <h2 className="mt-3 text-2xl font-semibold text-ink">
              {portal === 'admin' ? '管理员登录' : '运营人员登录'}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              此入口仅限平台工作人员使用，普通用户请返回用户端登录。
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
              <Input
                label="手机号"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="请输入工作人员手机号"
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
              <Button type="submit" fullWidth size="lg" loading={submitting} iconRight={<ArrowRight size={16} />}>
                进入{portal === 'admin' ? '管理端' : '运营端'}
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap justify-center gap-4 border-t border-line pt-4 text-xs text-ink-3">
              <Link to="/login" className="hover:text-brand-700">
                用户登录
              </Link>
              <Link to={portal === 'admin' ? '/ops/login' : '/admin/login'} className="hover:text-brand-700">
                {portal === 'admin' ? '运营端入口' : '管理端入口'}
              </Link>
            </div>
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
