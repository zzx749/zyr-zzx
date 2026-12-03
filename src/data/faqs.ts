export interface FaqItem {
  id: string
  category: '预订' | '取还车' | '费用' | '订单'
  question: string
  answer: string
}

export const faqs: FaqItem[] = [
  {
    id: 'faq-days',
    category: '预订',
    question: '租期是怎么计算的？',
    answer:
      '按自然日计算，结束日期减去开始日期。开始日计入，结束日不计入，最少 1 天，最长 90 天。',
  },
  {
    id: 'faq-price',
    category: '费用',
    question: '日租、周租、月租是怎么计价的？',
    answer:
      '系统会自动比较日租、周租、月租的组合，选择最低价格，并在订单里展示套餐组合和优惠明细。',
  },
  {
    id: 'faq-deposit',
    category: '费用',
    question: '押金什么时候退？',
    answer:
      '押金在下单时展示并模拟支付，还车完成或取消订单后模拟退还。第一期不涉及真实资金交易。',
  },
  {
    id: 'faq-one-way',
    category: '取还车',
    question: '取车和还车地点怎么确定？',
    answer:
      '车辆由个人车主发布，平台不设统一取还车点。订单支付后，租客可通过订单与车主沟通，自行约定线下取车、还车的地点和时间，并在交接时上传照片留证。',
  },
  {
    id: 'faq-cancel',
    category: '订单',
    question: '下单后可以取消吗？',
    answer:
      '待支付、待确认、待取车订单可以取消；取车后不能取消，但可以申请提前还车。',
  },
  {
    id: 'faq-extend',
    category: '订单',
    question: '租期中可以续租吗？',
    answer:
      '可以。续租需要选择新的结束日期，系统会校验车主后续可租时间并计算补交金额，车主审核通过后更新租期。',
  },
  {
    id: 'faq-payment',
    category: '费用',
    question: '为什么订单有 15 分钟支付时限？',
    answer:
      '为了避免车辆被长期占用，待支付订单会临时锁定该车源的租期 15 分钟。超时未支付会自动取消并释放时段。',
  },
  {
    id: 'faq-return',
    category: '取还车',
    question: '提前还车会退未使用的租金吗？',
    answer:
      '第一期演示规则为：押金退还，未使用租金不退，无违约金。正式规则以后续版本为准。',
  },
]
