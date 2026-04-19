import type { BillType } from './types.js'

const PLACEHOLDERS = new Set(['', '-', 'n/d', 'n.d.', 'nd', '–', '—'])

function isPlaceholder(raw: unknown): boolean {
  if (raw === null || raw === undefined) return true
  if (typeof raw !== 'string') return false
  return PLACEHOLDERS.has(raw.trim().toLowerCase())
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

function isValidYmd(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false
  const dt = new Date(Date.UTC(y, m - 1, d))
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  )
}

export function parseItalianDate(raw: string): string | null {
  if (isPlaceholder(raw)) return null
  const s = String(raw).trim()

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (iso) {
    const [, y, m, d] = iso
    return isValidYmd(+y, +m, +d) ? `${y}-${m}-${d}` : null
  }

  const ita = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(s)
  if (!ita) return null
  const [, dStr, mStr, yStr] = ita
  let y = +yStr
  if (yStr.length === 2) y = y > 50 ? 1900 + y : 2000 + y
  const m = +mStr
  const d = +dStr
  if (!isValidYmd(y, m, d)) return null
  return `${y}-${pad2(m)}-${pad2(d)}`
}

export function parseItalianNumber(raw: string): number | null {
  if (isPlaceholder(raw)) return null
  if (typeof raw !== 'string' && typeof raw !== 'number') return null
  let s = String(raw).trim()
  s = s.replace(/[€$£\s]/g, '')
  if (s === '') return null

  const hasComma = s.includes(',')
  const hasDot = s.includes('.')

  if (hasComma) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (hasDot) {
    const parts = s.split('.')
    const lastIsThousands = parts.length > 1 && parts.slice(1).every((p) => p.length === 3)
    if (lastIsThousands && parts.length >= 2) {
      s = parts.join('')
    }
  }

  if (!/^-?\d+(\.\d+)?$/.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export function detectBillType(extractedText: string): BillType | null {
  if (!extractedText || typeof extractedText !== 'string') return null
  const t = extractedText.toLowerCase()
  const electricity = t.includes('kwh') && t.includes('pod')
  const gas = t.includes('smc') && t.includes('pdr')
  if (electricity && !gas) return 'electricity'
  if (gas && !electricity) return 'gas'
  return null
}
