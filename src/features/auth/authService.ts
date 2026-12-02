const encoder = new TextEncoder()

export function createPasswordSalt(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `salt-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('当前浏览器不支持本地密码哈希，请使用现代浏览器。')
  }

  const digest = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`${password}${salt}`),
  )

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function isValidPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone.trim())
}

export function isValidPassword(password: string): boolean {
  return /^(?=.*[A-Za-z])(?=.*\d).{8,20}$/.test(password)
}

export function normalizePhone(phone: string): string {
  return phone.trim()
}
