import { describe, test, expect } from 'vitest'
import { parseItalianDate, parseItalianNumber, detectBillType } from '../src/normalize.js'

describe('parseItalianDate', () => {
  test('should parse slash-separated DD/MM/YYYY when valid', () => {
    expect(parseItalianDate('15/03/2026')).toBe('2026-03-15')
  })
  test('should parse dash-separated DD-MM-YYYY when valid', () => {
    expect(parseItalianDate('15-03-2026')).toBe('2026-03-15')
  })
  test('should parse dot-separated DD.MM.YYYY when valid', () => {
    expect(parseItalianDate('15.03.2026')).toBe('2026-03-15')
  })
  test('should expand 2-digit year >50 to 19xx', () => {
    expect(parseItalianDate('15/3/85')).toBe('1985-03-15')
  })
  test('should expand 2-digit year <=50 to 20xx', () => {
    expect(parseItalianDate('15/3/26')).toBe('2026-03-15')
  })
  test('should be idempotent on already-ISO strings', () => {
    expect(parseItalianDate('2026-03-15')).toBe('2026-03-15')
  })
  test('should return null for empty string', () => {
    expect(parseItalianDate('')).toBeNull()
  })
  test('should return null for null/undefined-like inputs', () => {
    expect(parseItalianDate(null as unknown as string)).toBeNull()
    expect(parseItalianDate(undefined as unknown as string)).toBeNull()
  })
  test('should return null for "n/d" placeholder', () => {
    expect(parseItalianDate('n/d')).toBeNull()
  })
  test('should return null for invalid date 32/13/2026', () => {
    expect(parseItalianDate('32/13/2026')).toBeNull()
  })
  test('should return null for non-date garbage', () => {
    expect(parseItalianDate('hello')).toBeNull()
  })
})

describe('parseItalianNumber', () => {
  test('should parse Italian thousands+decimal "1.234,56"', () => {
    expect(parseItalianNumber('1.234,56')).toBe(1234.56)
  })
  test('should parse comma decimal "1234,56"', () => {
    expect(parseItalianNumber('1234,56')).toBe(1234.56)
  })
  test('should pass through US-style "1234.56"', () => {
    expect(parseItalianNumber('1234.56')).toBe(1234.56)
  })
  test('should strip currency symbol "€ 123,45"', () => {
    expect(parseItalianNumber('€ 123,45')).toBe(123.45)
  })
  test('should treat dot as thousands when no comma "1.234"', () => {
    expect(parseItalianNumber('1.234')).toBe(1234)
  })
  test('should return null for empty string', () => {
    expect(parseItalianNumber('')).toBeNull()
  })
  test('should return null for "-" placeholder', () => {
    expect(parseItalianNumber('-')).toBeNull()
  })
  test('should return null for null input', () => {
    expect(parseItalianNumber(null as unknown as string)).toBeNull()
  })
  test('should return null for non-numeric garbage', () => {
    expect(parseItalianNumber('abc')).toBeNull()
  })
})

describe('detectBillType', () => {
  test('should detect electricity from kWh + POD', () => {
    expect(detectBillType('Consumo 1234 kWh — POD IT001E12345678')).toBe('electricity')
  })
  test('should detect gas from Smc + PDR', () => {
    expect(detectBillType('Consumo 250 Smc — PDR 01234567890123')).toBe('gas')
  })
  test('should return null on ambiguous text', () => {
    expect(detectBillType('Bolletta del mese di marzo')).toBeNull()
  })
})
