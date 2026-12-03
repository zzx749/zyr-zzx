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
    name: '林同学',
    scene: '通勤 · 月租',
    rating: 5,
    content:
      '在学校论坛看到车主发布的车，月租比每天打车省很多。车主就住隔壁宿舍楼，取车时一起检查了车况，交接很顺利。',
  },
  {
    id: 'review-2',
    name: '周同学',
    scene: '周末 · 日租',
    rating: 5,
    content:
      '临时想带朋友逛校园周边，日租很灵活。费用明细写得很清楚，订单里还能看到双方的交接照片，押金还车后就退了。',
  },
  {
    id: 'review-3',
    name: '陈同学',
    scene: '实习 · 周租',
    rating: 4,
    content:
      '实习一个月，周租刚好合适。和车主约在地铁站附近交接，折叠车可以直接推进电梯，整体体验比预想中顺。',
  },
]
