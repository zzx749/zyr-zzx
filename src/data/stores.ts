import type { Store } from '@/domain/types'

export const stores: Store[] = [
  {
    id: 'store-jingan',
    name: '静安寺店',
    district: '静安区',
    address: '愚园路 88 号',
    hours: '09:00–20:00',
    phone: '021-5555-0101',
    status: 'OPEN',
    pickupEnabled: true,
    returnEnabled: true,
    campusId: 'campus-main',
  },
  {
    id: 'store-xujiahui',
    name: '徐家汇店',
    district: '徐汇区',
    address: '虹桥路 100 号',
    hours: '09:00–21:00',
    phone: '021-5555-0102',
    status: 'OPEN',
    pickupEnabled: true,
    returnEnabled: true,
    campusId: 'campus-main',
  },
  {
    id: 'store-lujiazui',
    name: '陆家嘴店',
    district: '浦东新区',
    address: '世纪大道 200 号',
    hours: '08:30–20:30',
    phone: '021-5555-0103',
    status: 'OPEN',
    pickupEnabled: true,
    returnEnabled: true,
    campusId: 'campus-east',
  },
  {
    id: 'store-zhongshan',
    name: '中山公园店',
    district: '长宁区',
    address: '长宁路 300 号',
    hours: '09:00–20:00',
    phone: '021-5555-0104',
    status: 'OPEN',
    pickupEnabled: true,
    returnEnabled: true,
    campusId: 'campus-east',
  },
]

export function getStoreById(id: string): Store | undefined {
  return stores.find((store) => store.id === id)
}
