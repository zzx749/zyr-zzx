export type MediaCredit = {
  id: string
  file: string
  kind: 'STOCK' | 'BRAND' | 'PLACEHOLDER'
  title: string
  author: string
  license: string
  licenseUrl: string
  sourceUrl: string
  note: string
}

/**
 * Licensed stand-in photographs used by the demo.
 * Every entry is also mirrored in public/media/licenses.json.
 * These are examples, never an owner's own vehicle.
 */
export const MEDIA_CREDITS: MediaCredit[] = [
  {
    id: 'bell-parking',
    file: '/media/brand/hero-bell.webp',
    kind: 'STOCK',
    title: '停放的自行车与车铃细节',
    author: 'Jules Verne Times Two',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Detail_of_a_bicycle_handlebar_and_pink_bell_amidst_hundreds_of_parked_bicycles,_Central_Station,_Amsterdam,_Netherlands_julesvernex2.jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'rear-seat',
    file: '/media/brand/rear-seat.webp',
    kind: 'STOCK',
    title: '城市自行车后座与靠背',
    author: 'MenkinAlRire',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Children%27s_bicycle_seat,_Bologna.jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'navy-wheel',
    file: '/media/brand/navy-wheel.webp',
    kind: 'STOCK',
    title: '深蓝色城市自行车前轮',
    author: 'freestocks.org',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Navy_bicycle_with_wheel_(Unsplash).jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'saddle',
    file: '/media/bikes/bike-s1/saddle.webp',
    kind: 'STOCK',
    title: '车座与后轮细节',
    author: 'Alejandro Lopez',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Macro_black_bike_rack_(Unsplash).jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'yellow-hub',
    file: '/media/bikes/bike-s2/yellow-hub.webp',
    kind: 'STOCK',
    title: '黄色自行车后轮与链条',
    author: 'Chris Becker',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Close_up_yellow_bike_(Unsplash).jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'cassette',
    file: '/media/bikes/bike-x1/cassette.webp',
    kind: 'STOCK',
    title: '红色车架上的飞轮与链条',
    author: 'Wayne Bishop',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Wheel_and_gears_of_bicycle_(Unsplash).jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'chain',
    file: '/media/bikes/bike-x3/chain.webp',
    kind: 'STOCK',
    title: '链条与飞轮特写',
    author: 'NonNerd',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Close_up_seven_speed_gear.jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'basket',
    file: '/media/bikes/bike-v1/basket.webp',
    kind: 'STOCK',
    title: '车筐与车把',
    author: 'Scott Webb',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Bicycle_Basket_Pots_Plants_(Unsplash).jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'pyongyang-ebike',
    file: '/media/bikes/bike-c1/pyongyang.webp',
    kind: 'STOCK',
    title: '黑色城市电动车',
    author: 'Jan Engelhardt',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Electric_bicycle_in_Pyongyang.jpg',
    note: '示例图片，非车主实拍。',
  },
  {
    id: 'derailleur',
    file: '/media/bikes/detail/derailleur.webp',
    kind: 'STOCK',
    title: '后拨与飞轮细节',
    author: 'Vegasjon',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Bicycles_on_the_campus_of_Harvard_University.JPG',
    note: '示例图片，非车主实拍。',
  },
]

export const MEDIA_CREDIT_BY_ID = new Map(
  MEDIA_CREDITS.map((credit) => [credit.id, credit]),
)
