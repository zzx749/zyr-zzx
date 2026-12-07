import { Container } from '@/components/ui/Container'
import { usePageMeta } from '@/hooks/usePageMeta'

const sections = [
  {
    title: '1. 平台定位',
    body: '绿行 GreenRide 是面向高校校园的 C2C 电动车租赁交易平台。平台不经营实体门店，不拥有统一租赁车队，也不设置统一的线下取还车点。车辆由个人车主自主发布，租客与车主通过平台建立交易关系。当前版本为本地前端演示，不连接真实支付、实名或文件存储服务。',
  },
  {
    title: '2. 预约与支付',
    body: '订单创建后进入待支付状态，并临时锁定该车源的租期 15 分钟。超过 15 分钟未完成模拟支付，订单将自动取消并释放时段。支付页仅提供模拟支付，不产生真实扣款。平台按配置的佣金比例从有效交易中收取服务佣金。',
  },
  {
    title: '3. 租期与线下交接',
    body: '租期按自然日计算，结束日期减去开始日期，开始日计入、结束日不计入。具体可租日期、最短和最长租期由车主设置。取车和还车由车主与租客线下自行约定地点和时间完成，平台不安排工作人员现场交接，仅提供订单记录、交接确认和照片留存功能。',
  },
  {
    title: '4. 押金',
    body: '押金按车辆单独展示，不计入租金优惠。模拟支付后押金标记为已支付；还车确认或取消订单后按平台规则模拟退还。第一期不实现真实资金流转，也不实现损坏扣款。',
  },
  {
    title: '5. 保险与其他费用',
    body: '保险为可选演示费用，按租赁天数计算。保险与押金单独展示，所有费用在订单确认页和支付页逐项列出。平台佣金由车主收益中扣除，不向租客额外收取。',
  },
  {
    title: '6. 取消、续租与提前还车',
    body: '待支付、待确认、待取车订单可以取消；取车后不能取消，只能申请续租或提前还车。续租需校验车辆后续可租时间，并提交车主审核。提前还车的演示规则为押金退还、未使用租金不退、无违约金。',
  },
  {
    title: '7. 用户与车主责任',
    body: '租客应如实填写租车人信息，按约定时间与车主完成线下交接，遵守城市道路骑行规则。车主应如实填写车辆资料、设置合理价格和可租时间，并对车辆合法性、安全状况负责。双方应在交接时上传真实照片留证。',
  },
  {
    title: '8. 争议处理',
    body: '如对车辆状况、交接记录或费用产生争议，可通过订单发起投诉并上传证据。平台运营人员会结合订单记录、交接照片和双方说明进行协调；退款、结算等资金操作需具备独立财务权限。',
  },
  {
    title: '9. 联系我们',
    body: '如对订单、费用或规则有疑问，可通过帮助中心的客服电话与邮箱联系我们。正式上线前，本协议将根据真实业务与法律意见更新。',
  },
]

export function TermsPage() {
  usePageMeta({"title":"租赁服务协议｜绿行 GreenRide","description":"绿行校园租赁服务协议。"})
  return (
    <Container className="py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-brand-700">
          服务条款
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          租赁服务协议
        </h1>
        <p className="mt-3 text-sm leading-7 text-ink-2">
          最后更新：2026-12-03 · 本协议为前端演示版本，不构成正式法律文件。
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
