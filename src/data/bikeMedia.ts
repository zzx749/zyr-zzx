import type { BikeModel } from '@/domain/types'

export type MediaKind = 'OWNER' | 'STOCK' | 'PLACEHOLDER'

export interface BikeMediaImage {
  src: string
  width: number
  height: number
  alt: string
  creditId?: string
}

export interface BikeMediaEntry {
  bikeId: string
  kind: MediaKind
  images: BikeMediaImage[]
  creditIds: string[]
}

const PLACEHOLDER = '/images/bike-placeholder.svg'

const img = (
  src: string,
  alt: string,
  creditId?: string,
): BikeMediaImage => ({
  src,
  width: 1280,
  height: 853,
  alt,
  creditId,
})

const stock = (
  bikeId: string,
  images: BikeMediaImage[],
  creditIds: string[],
): BikeMediaEntry => ({ bikeId, kind: 'STOCK', images, creditIds })

/**
 * Demo-only stock images, resolved at render time.
 *
 * Do not replace BikeModel.coverImage to swap images: the seed state is
 * persisted in localStorage, so existing sessions would keep the old URLs.
 * This registry overrides presentation without touching the data model.
 */
export const BIKE_MEDIA: Record<string, BikeMediaEntry> = {
  'bike-c1': stock(
    'bike-c1',
    [
      img(
        '/media/bikes/bike-c1/pyongyang.webp',
        '示例车辆图：黑色城市电动车停在道路旁',
        'pyongyang-ebike',
      ),
      img(
        '/media/bikes/bike-x1/cassette.webp',
        '示例车辆图：红色车架上的飞轮与链条',
        'cassette',
      ),
      img(
        '/media/bikes/bike-v1/basket.webp',
        '示例车辆图：车筐与车把细节',
        'basket',
      ),
    ],
    ['pyongyang-ebike', 'cassette', 'basket'],
  ),
  'bike-c2': stock(
    'bike-c2',
    [
      img(
        '/media/bikes/bike-c2/front-wheel.webp',
        '示例车辆图：深蓝色城市自行车前轮',
        'navy-wheel',
      ),
      img(
        '/media/bikes/bike-s1/saddle.webp',
        '示例车辆图：车座与后轮细节',
        'saddle',
      ),
      img(
        '/media/bikes/detail/bell.webp',
        '示例车辆图：停在校园里的自行车与车铃',
        'bell-parking',
      ),
    ],
    ['navy-wheel', 'saddle', 'bell-parking'],
  ),
  'bike-s1': stock(
    'bike-s1',
    [
      img(
        '/media/bikes/bike-s1/saddle.webp',
        '示例车辆图：黑色车座与后轮',
        'saddle',
      ),
      img(
        '/media/bikes/bike-s2/yellow-hub.webp',
        '示例车辆图：黄色自行车后轮与链条',
        'yellow-hub',
      ),
      img(
        '/media/bikes/detail/derailleur.webp',
        '示例车辆图：后拨与飞轮细节',
        'derailleur',
      ),
    ],
    ['saddle', 'yellow-hub', 'derailleur'],
  ),
  'bike-s2': stock(
    'bike-s2',
    [
      img(
        '/media/bikes/bike-s2/yellow-hub.webp',
        '示例车辆图：黄色自行车后轮与链条',
        'yellow-hub',
      ),
      img(
        '/media/bikes/bike-c2/front-wheel.webp',
        '示例车辆图：深蓝色城市自行车前轮',
        'navy-wheel',
      ),
      img(
        '/media/bikes/bike-v1/basket.webp',
        '示例车辆图：车筐与车把细节',
        'basket',
      ),
    ],
    ['yellow-hub', 'navy-wheel', 'basket'],
  ),
  'bike-x1': stock(
    'bike-x1',
    [
      img(
        '/media/bikes/bike-x1/cassette.webp',
        '示例车辆图：红色车架上的飞轮与链条',
        'cassette',
      ),
      img(
        '/media/bikes/bike-x3/chain.webp',
        '示例车辆图：链条与飞轮特写',
        'chain',
      ),
      img(
        '/media/bikes/bike-v1/basket.webp',
        '示例车辆图：车筐与车把细节',
        'basket',
      ),
    ],
    ['cassette', 'chain', 'basket'],
  ),
  'bike-x3': stock(
    'bike-x3',
    [
      img(
        '/media/bikes/bike-x3/chain.webp',
        '示例车辆图：链条与飞轮特写',
        'chain',
      ),
      img(
        '/media/bikes/bike-x1/cassette.webp',
        '示例车辆图：红色车架上的飞轮与链条',
        'cassette',
      ),
      img(
        '/media/bikes/bike-v2/rear-seat.webp',
        '示例车辆图：城市自行车后座与靠背',
        'rear-seat',
      ),
    ],
    ['chain', 'cassette', 'rear-seat'],
  ),
  'bike-v1': stock(
    'bike-v1',
    [
      img(
        '/media/bikes/bike-v1/basket.webp',
        '示例车辆图：车筐与车把细节',
        'basket',
      ),
      img(
        '/media/bikes/detail/bell.webp',
        '示例车辆图：停在校园里的自行车与车铃',
        'bell-parking',
      ),
      img(
        '/media/bikes/bike-s1/saddle.webp',
        '示例车辆图：车座与后轮细节',
        'saddle',
      ),
    ],
    ['basket', 'bell-parking', 'saddle'],
  ),
  'bike-v2': stock(
    'bike-v2',
    [
      img(
        '/media/bikes/bike-v2/rear-seat.webp',
        '示例车辆图：城市自行车后座与靠背',
        'rear-seat',
      ),
      img(
        '/media/bikes/bike-v1/basket.webp',
        '示例车辆图：车筐与车把细节',
        'basket',
      ),
      img(
        '/media/bikes/bike-c2/front-wheel.webp',
        '示例车辆图：深蓝色城市自行车前轮',
        'navy-wheel',
      ),
    ],
    ['rear-seat', 'basket', 'navy-wheel'],
  ),
}

const placeholderEntry = (bikeId: string): BikeMediaEntry => ({
  bikeId,
  kind: 'PLACEHOLDER',
  images: [
    {
      src: PLACEHOLDER,
      width: 1600,
      height: 1200,
      alt: '车辆占位图',
    },
  ],
  creditIds: [],
})

function isRealUpload(src: string | undefined): boolean {
  return Boolean(src && src !== PLACEHOLDER)
}

export function resolveBikeMedia(bike: BikeModel): BikeMediaEntry {
  const ownerImages = (bike.images?.length ? bike.images : [bike.coverImage]).filter(
    isRealUpload,
  )

  if (ownerImages.length > 0) {
    return {
      bikeId: bike.id,
      kind: 'OWNER',
      images: ownerImages.map((src) => ({
        src,
        width: 1280,
        height: 853,
        alt: `${bike.name} 车主实拍图`,
      })),
      creditIds: [],
    }
  }

  return BIKE_MEDIA[bike.id] ?? placeholderEntry(bike.id)
}

export function resolveBikeMediaById(bikeId: string): BikeMediaEntry {
  return BIKE_MEDIA[bikeId] ?? placeholderEntry(bikeId)
}
