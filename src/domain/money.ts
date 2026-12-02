import type { MoneyCents } from './types'

const cnyFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 0,
})

export function formatMoney(
  cents: MoneyCents,
  options: { alwaysShowDecimals?: boolean } = {},
): string {
  const sign = cents < 0 ? '-' : ''
  const absolute = Math.abs(Math.round(cents))
  const yuan = Math.floor(absolute / 100)
  const fen = absolute % 100

  if (options.alwaysShowDecimals || fen > 0) {
    return `${sign}¥${cnyFormatter.format(yuan)}.${String(fen).padStart(2, '0')}`
  }

  return `${sign}¥${cnyFormatter.format(yuan)}`
}

export function formatMoneyParts(cents: MoneyCents): {
  symbol: string
  integer: string
  decimal: string
} {
  const absolute = Math.abs(Math.round(cents))
  const yuan = Math.floor(absolute / 100)
  const fen = absolute % 100

  return {
    symbol: cents < 0 ? '-¥' : '¥',
    integer: cnyFormatter.format(yuan),
    decimal: fen > 0 ? `.${String(fen).padStart(2, '0')}` : '',
  }
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(value)
}
