import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, LockKeyhole, Phone, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'
import { usePageMeta } from '@/hooks/usePageMeta'

function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/app'
  return value
}

export function RegisterPage() {
  const { currentUser, register } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  usePageMeta({
    title: '注册｜绿行 GreenRide',
    description: '注册绿行账号，完成学生认证后预约校园电动车。',
  })
  const [params] = useSearchParams()
  const redirect = safeRedirect(params.get('redirect'))

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (currentUser) {
    return <Navigate to={redirect} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (password !== confirmPassword) {
      setError('两次输入的密码不一致。')
      return
    }
    if (!agreed) {
      setError('请先阅读并同意租赁服务协议和隐私政策。')
      return
    }

    setSubmitting(true)
    setError('')
    const result = await register({ name, phone, password })
    setSubmitting(false)

    if (!result.ok) {
      setError(result.message ?? '注册失败，请稍后重试。')
      return
    }

    toast({
      title: '注册成功',
      description: '欢迎使用绿行校园租赁。',
      tone: 'success',
    })
    navigate(redirect, { replace: true })
  }

  return (
    <Container className="py-12 sm:py-20">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-[0.95fr_1.05fr]">
        <div className="hidden bg-brand-800 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div>
            <Badge className="bg-white/10 text-white" tone="neutral">
              New rider
            </Badge>
            <h1 className="mt-6 text-4xl font-semibold leading-tight">
              注册之后，
              <br />
              校园多一种走法。
            </h1>
            <p className="mt-4 text-sm leading-7 text-white/60">
              注册后可以完成学生认证，按日租、周租、月租预约校园车辆。
            </p>
          </div>
          <div className="rounded-2xl bg-white/8 p-5 text-sm leading-7 text-white/65">
            演示环境使用本地账户，不会发送真实短信，也不会上传个人信息。
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <p className="text-sm font-medium text-brand-700">
            创建账号
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">注册绿行</h2>
          <p className="mt-2 text-sm text-ink-2">
            已有账号？
            <Link
              to={`/login?redirect=${encodeURIComponent(redirect)}`}
              className="ml-1 font-medium text-brand-700 hover:underline"
            >
              直接登录
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <Input
              label="姓名"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="请输入姓名"
              leadingIcon={<UserRound size={16} />}
              autoComplete="name"
            />
            <Input
              label="手机号"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="请输入 11 位手机号"
              leadingIcon={<Phone size={16} />}
              autoComplete="tel"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="密码"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="8–20 位字母 + 数字"
                leadingIcon={<LockKeyhole size={16} />}
                autoComplete="new-password"
              />
              <Input
                label="确认密码"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="再次输入密码"
                leadingIcon={<LockKeyhole size={16} />}
                autoComplete="new-password"
              />
            </div>

            <label className="flex items-start gap-2 text-xs leading-6 text-ink-2">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(event) => setAgreed(event.target.checked)}
                className="mt-1 size-4 accent-brand-600"
              />
              <span>
                我已阅读并同意
                <Link to="/terms" className="mx-1 text-brand-700 hover:underline">
                  租赁服务协议
                </Link>
                和
                <Link to="/privacy" className="mx-1 text-brand-700 hover:underline">
                  隐私政策
                </Link>
              </span>
            </label>

            {error ? <p className="text-xs text-danger">{error}</p> : null}

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={submitting}
              iconRight={<ArrowRight size={16} />}
            >
              注册并登录
            </Button>
          </form>
        </div>
      </div>
    </Container>
  )
}
