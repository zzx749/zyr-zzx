import type { VehicleUnit } from '@/domain/types'
import { bikes } from './bikes'
import { stores } from './stores'

export const units: VehicleUnit[] = bikes.flatMap((bike) =>
  stores.flatMap((store) =>
    [1, 2].map((sequence) => {
      const index = bikes.indexOf(bike) * stores.length * 2 + stores.indexOf(store) * 2 + sequence
      return {
        id: `unit-${bike.modelCode.toLowerCase()}-${store.id.replace('store-', '')}-${sequence}`,
        modelId: bike.id,
        storeId: store.id,
        plateNo: `沪A·${String(index).padStart(4, '0')}`,
        status: index % 19 === 0 ? 'MAINTENANCE' : 'AVAILABLE',
        dispatchStatus: 'NONE',
      } satisfies VehicleUnit
    }),
  ),
)

export function getUnitsForBikeAtStore(
  modelId: string,
  storeId: string,
): VehicleUnit[] {
  return units.filter(
    (unit) => unit.modelId === modelId && unit.storeId === storeId,
  )
}
