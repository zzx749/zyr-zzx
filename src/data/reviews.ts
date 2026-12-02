export interface Review {
  id: string
  name: string
  scene: string
  rating: number
  content: string
}

export const reviews: Review[] = [
  {
    id: 'review-1',
    name: '林女士',
    scene: '通勤 · 月租',
    rating: 5,
    content:
      '公司离家 6 公里，月租比每天打车省很多。车况很整，门店取车也快，周末还能换一台长续航去郊外。',
  },
  {
    id: 'review-2',
    name: '周先生',
    scene: '周末 · 日租',
    rating: 5,
    content:
      '临时想带朋友逛城市，日租很灵活。费用明细写得很清楚，押金还车后就退了，没有隐藏收费。',
  },
  {
    id: 'review-3',
    name: '陈同学',
    scene: '实习 · 周租',
    rating: 4,
    content:
      '实习一个月，周租刚好合适。折叠车可以推进电梯，门店离地铁站也不远，整体体验比预想中顺。',
  },
]
