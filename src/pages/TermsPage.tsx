import { Container } from '@/components/ui/Container'

const sections = [
  {
    title: '1. 服务说明',
    body: '绿行 GreenRide 提供城市电动自行车租赁演示服务。用户可在线上选择车型、租期、取还门店并提交预约。当前版本为本地前端演示，不连接真实门店、支付或车辆定位系统。',
  },
  {
    title: '2. 预约与支付',
    body: '订单创建后进入待支付状态，并临时锁定车辆库存 15 分钟。超过 15 分钟未完成模拟支付，订单将自动取消，库存与优惠券自动释放。支付页仅提供模拟支付，不产生真实扣款。',
  },
  {
    title: '3. 租期与取还车',
    body: '租期按自然日计算，结束日期减去开始日期，开始日计入、结束日不计入，最短 1 天，最长 90 天。取还车需在门店营业时间内完成。支持异地还车，第一期演示异地还车费为 20 元。',
  },
  {
    title: '4. 押金',
    body: '押金按车型单独展示，不计入租金优惠。模拟支付后押金标记为已支付；还车完成或取消订单后模拟退还。第一期不实现真实资金流转，也不实现损坏扣款。',
  },
  {
    title: '5. 保险与其他费用',
    body: '保险为可选演示费用，按租赁天数计算。保险、异地还车费与押金不参与优惠券抵扣。所有费用在订单确认页和支付页逐项展示。',
  },
  {
    title: '6. 取消、续租与提前还车',
    body: '待支付、待确认、待取车订单可以取消；取车后不能取消，只能申请续租或提前还车。续租需校验后续库存并提交门店审核，审核通过后更新租期与费用。提前还车的演示规则为押金退还、未使用租金不退、无违约金。',
  },
  {
    title: '7. 用户责任',
    body: '用户应如实填写租车人信息，按约定时间取还车辆，遵守城市道路骑行规则。演示环境中的所有姓名、手机号与订单均为本地模拟数据。',
  },
  {
    title: '8. 联系我们',
    body: '如对订单、费用或规则有疑问，可通过帮助中心的客服电话与邮箱联系我们。正式上线前，本协议将根据真实业务与法律意见更新。',
  },
]

export function TermsPage() {
  return (
    <Container className="py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          租赁服务协议
        </h1>
        <p className="mt-3 text-sm leading-7 text-ink-2">
          最后更新：2026-12-02 · 本协议为前端演示版本，不构成正式法律文件。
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
