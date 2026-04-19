import { describe, test, expect } from 'vitest'
import { billExtractionSchema, billFormSchema } from '../src/schema.js'
import type { BillExtractionResult } from '../src/types.js'

const valid: BillExtractionResult = {
  type: 'electricity',
  supplier: 'A2A',
  customerName: 'Mario Rossi',
  podPdr: 'IT001E12345678',
  periodStart: '2026-01-01',
  periodEnd: '2026-01-31',
  consumption: 234.5,
  consumptionUnit: 'kWh',
  totalAmount: 89.9,
  dueDate: '2026-02-28',
  invoiceNumber: 'INV-001',
  rawDetail: { items: [] },
}

describe('billExtractionSchema', () => {
  test('should accept a valid object', () => {
    expect(billExtractionSchema.safeParse(valid).success).toBe(true)
  })
  test('should reject invalid type enum', () => {
    const bad = { ...valid, type: 'water' }
    const r = billExtractionSchema.safeParse(bad)
    expect(r.success).toBe(false)
  })
  test('should reject non-ISO periodStart', () => {
    const bad = { ...valid, periodStart: '15/03/2026' }
    const r = billExtractionSchema.safeParse(bad)
    expect(r.success).toBe(false)
  })
  test('should accept null on nullable fields', () => {
    const nullable = {
      ...valid,
      customerName: null,
      podPdr: null,
      periodStart: null,
      periodEnd: null,
      consumption: null,
      consumptionUnit: null,
      totalAmount: null,
      dueDate: null,
      invoiceNumber: null,
    }
    expect(billExtractionSchema.safeParse(nullable).success).toBe(true)
  })
  test('should require supplier (non-null)', () => {
    const bad = { ...valid, supplier: null }
    expect(billExtractionSchema.safeParse(bad).success).toBe(false)
  })
})

describe('billFormSchema', () => {
  test('should accept the same object minus rawDetail', () => {
    const { rawDetail: _r, ...form } = valid
    expect(billFormSchema.safeParse(form).success).toBe(true)
  })
  test('should NOT require rawDetail', () => {
    const { rawDetail: _r, ...form } = valid
    const r = billFormSchema.safeParse(form)
    expect(r.success).toBe(true)
  })
})
