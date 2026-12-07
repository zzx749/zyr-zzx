import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Phone } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { DEMO_PASSWORD, DEMO_PHONE } from '@/data/seed'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'

function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/app'
  return value
}

export function LoginPage() {
  const { currentUser, login } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  usePageMeta({
    title: '登录｜绿行 GreenRide',
    description: '登录绿行，查看校园车源、订单与身份认证。',
  })
  const [params] = useSearchParams()
  const redirect = safeRedirect(params.get('redirect'))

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
  if (currentUser) {
    return <Navigate to={redirect} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!phone.trim() || !password) {
      setError('请输入手机号和密码。')
      return
    }

    setSubmitting(true)
    setError('')
    const result = await login(phone, password)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.message ?? '登录失败，请稍后重试。')
      return
    }

    toast({ title: '登录成功', tone: 'success' })
    const destination =
      result.role === 'ADMIN'
        ? '/admin'
        : result.role === 'OPERATOR'
          ? '/ops'
          : redirect
    navigate(destination, { replace: true })
  }

  return (
    <Container className="py-12 sm:py-20">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-[0.95fr_1.05fr]">
        <div className="hidden bg-brand-800 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div>
            <Badge className="bg-white/10 text-white" tone="neutral">
              GreenRide account
            </Badge>
            <h1 className="mt-6 text-4xl font-semibold leading-tight">
              登录后，
              <br />
              继续你的校园出行。
            </h1>
            <p className="mt-4 text-sm leading-7 text-white/60">
              查看订单、管理当前租赁、完成身份认证，并把喜欢的车型加入收藏。
            </p>
          </div>
          <div className="rounded-2xl bg-white/8 p-5">
            <p className="text-xs font-medium text-white/50">演示账号</p>
            <p className="num mt-2 text-lg font-semibold">{DEMO_PHONE}</p>
            <p className="num text-sm text-white/65">{DEMO_PASSWORD}</p>
            <button
              type="button"
              onClick={() => {
                setPhone(DEMO_PHONE)
                setPassword(DEMO_PASSWORD)
                setError('')
              }}
              className="mt-4 rounded-control bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/15"
            >
              填入演示账号
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <p className="text-sm font-medium text-brand-700">
            欢迎回来
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">登录绿行</h2>
          <p className="mt-2 text-sm text-ink-2">
            还没有账号？
            <Link
              to={`/register?redirect=${encodeURIComponent(redirect)}`}
              className="ml-1 font-medium text-brand-700 hover:underline"
            >
              立即注册
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <Input
              label="手机号"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="请输入 11 位手机号"
              leadingIcon={<Phone size={16} />}
              autoComplete="tel"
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
              登录
            </Button>
          </form>

          <div className="mt-5 rounded-xl bg-warm-50 px-4 py-3 text-xs leading-6 text-ink-2 lg:hidden">
            <p>
              演示账号：<span className="num font-medium text-ink">{DEMO_PHONE}</span>
              {' / '}
              <span className="num font-medium text-ink">{DEMO_PASSWORD}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setPhone(DEMO_PHONE)
                setPassword(DEMO_PASSWORD)
                setError('')
              }}
              className="mt-2 rounded-control bg-white px-3 py-1.5 text-xs font-medium text-brand-700"
            >
              填入演示账号
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-ink-3">
            登录即表示你同意
            <Link to="/terms" className="mx-1 text-brand-700 hover:underline">
              租赁服务协议
            </Link>
            和
            <Link to="/privacy" className="mx-1 text-brand-700 hover:underline">
              隐私政策
            </Link>
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-line pt-4 text-xs text-ink-3">
            <Link to="/management/login" className="font-medium text-brand-700 hover:underline">
              管理端入口
            </Link>
          </div>
        </div>
      </div>
    </Container>
  )
}
