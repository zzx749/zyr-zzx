import { Container } from '@/components/ui/Container'
import { usePageMeta } from '@/hooks/usePageMeta'

const sections = [
  {
    title: '1. 我们收集什么',
    body: '演示版本仅收集你主动填写的姓名、手机号、邮箱（选填）以及订单相关信息。我们不收集身份证号、银行卡号、精确定位或人脸信息。',
  },
  {
    title: '2. 数据如何使用',
    body: '姓名与手机号用于订单展示、线下交接联系与本地账户区分；邮箱仅用于演示资料展示。订单数据用于计算租期、费用、时段占用与状态流转。交接照片与投诉证据会关联到对应订单并保存在本地状态中。',
  },
  {
    title: '3. 数据存储在哪里',
    body: '当前版本使用浏览器 localStorage 保存用户、订单、收藏与车辆占用数据，使用 sessionStorage 保存预约草稿。所有数据仅存在于当前浏览器，不会上传到服务器。',
  },
  {
    title: '4. 演示环境限制',
    body: '这是单浏览器前端演示，不具备真实多用户并发时段占用控制与生产级账户安全能力。清除浏览器站点数据后，本地账户与订单将无法恢复。',
  },
  {
    title: '5. 数据共享',
    body: '当前版本不向任何第三方共享数据，不接入真实支付、短信、地图或实名服务。',
  },
  {
    title: '6. 你的选择',
    body: '你可以随时退出登录、删除浏览器站点数据，或在个人中心使用“重置演示数据”恢复初始演示状态。',
  },
  {
    title: '7. 联系我们',
    body: '如对隐私政策有疑问，可通过帮助中心的客服邮箱 support@greenride.local 联系我们。',
  },
]

export function PrivacyPage() {
  usePageMeta({"title":"隐私政策｜绿行 GreenRide","description":"绿行如何处理与保护你的个人信息。"})
  return (
    <Container className="py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-brand-700">
          隐私政策
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          隐私政策
        </h1>
        <p className="mt-3 text-sm leading-7 text-ink-2">
          最后更新：2026-12-02 · 本政策适用于本地前端演示版本。
        </p>

        <div className="mt-8 space-y-7 rounded-2xl border border-line bg-white p-6 sm:p-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-base font-semibold text-ink">{section.title}</h2>
              <p className="mt-2 text-sm leading-7 text-ink-2">{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </Container>
  )
}
