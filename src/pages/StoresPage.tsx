import { ArrowRight, Clock3, MapPin, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { StoreCard } from '@/components/store/StoreCard'
import { useToast } from '@/components/ui/Toast'
import { useAppData } from '@/features/appData/AppDataContext'

export function StoresPage() {
  const { state } = useAppData()
  const { toast } = useToast()

  const copyAddress = async (name: string, address: string) => {
    try {
      await navigator.clipboard.writeText(`${name} ${address}`)
      toast({ title: '门店地址已复制', tone: 'success' })
    } catch {
      toast({ title: '复制失败，请手动选择文本', tone: 'error' })
    }
  }

  return (
    <Container className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Stores
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            城市门店
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-ink-2">
            覆盖静安寺、徐家汇、陆家嘴与中山公园。支持异地还车，还车后车辆进入待调度状态。
          </p>
        </div>
        <Badge tone="brand" icon={<MapPin size={12} />}>
          {state.stores.length} 家门店
        </Badge>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {state.stores.map((store) => (
          <StoreCard
            key={store.id}
            store={store}
            onCopyAddress={(item) => void copyAddress(item.name, item.address)}
          />
        ))}
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
          <SectionHeading
            eyebrow="Pickup & return"
            title="取还车说明"
            description="所有取还车均在门店营业时间内完成，取车时请核对车辆与随车装备。"
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Clock3,
                title: '营业时间内取还',
                text: '取车与还车需在门店营业时间内办理，具体时间以门店信息为准。',
              },
              {
                icon: MapPin,
                title: '支持异地还车',
                text: '可选择不同门店取还，第一期演示异地还车费为 ¥20。',
              },
              {
                icon: ShieldCheck,
                title: '还车检查',
                text: '还车时确认车辆外观、钥匙、头盔与充电器，完成后押金模拟退还。',
              },
              {
                icon: ArrowRight,
                title: '车辆调度',
                text: '异地还车后车辆进入待调度状态，不自动改变所属门店。',
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="rounded-xl bg-warm-50 p-4">
                  <Icon size={17} className="text-brand-600" />
                  <h3 className="mt-3 text-sm font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-ink-2">{item.text}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-brand-800 p-6 text-white sm:p-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">
              Pick a store
            </p>
            <h2 className="mt-3 text-2xl font-semibold leading-tight">
              从最近的门店开始你的城市路线。
            </h2>
            <p className="mt-3 text-sm leading-7 text-white/65">
              在车型列表选择取车门店和日期，即可查看该门店的真实可租车辆。
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/bikes" variant="secondary" size="sm" iconRight={<ArrowRight size={14} />}>
              查看可租车型
            </ButtonLink>
          </div>
        </div>
      </div>
    </Container>
  )
}
