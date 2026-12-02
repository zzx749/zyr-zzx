import type { BookingDraft } from '@/domain/types'

const PREFIX = 'ebike.bookingDraft.v1'

function draftKey(bikeId: string): string {
  return `${PREFIX}.${bikeId}`
}

export function loadBookingDraft(bikeId: string): BookingDraft | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(draftKey(bikeId))
    if (!raw) return null
    return JSON.parse(raw) as BookingDraft
  } catch {
    return null
  }
}

export function saveBookingDraft(draft: BookingDraft): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(draftKey(draft.bikeId), JSON.stringify(draft))
  } catch {
    // 本地草稿不可用时保持内存态。
  }
}

export function clearBookingDraft(bikeId: string): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(draftKey(bikeId))
  } catch {
    // ignore
  }
}
