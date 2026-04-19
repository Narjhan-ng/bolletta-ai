import { describe, it, expect, vi } from 'vitest'
import { useBillForm } from '../../app/composables/useBillForm'
import { ApiError } from '../../app/composables/createBillsApi'

const baseBill = {
  id: 'abc-123',
  type: 'electricity' as const,
  supplier: 'Acme',
  customerName: 'Mario',
  podPdr: 'IT001E12345678',
  periodStart: '2025-01-01',
  periodEnd: '2025-02-28',
  consumption: 123.4,
  consumptionUnit: 'kWh' as const,
  totalAmount: 99.9,
  dueDate: '2025-03-15',
  invoiceNumber: 'INV-1',
  sourceFilePath: 'bills/x.pdf',
  sourceMimeType: 'application/pdf',
  extractionModel: 'gemini-2.5-flash',
  extractionCostEur: 0.002,
  rawExtraction: {},
  createdAt: '2025-03-01T10:00:00Z',
  updatedAt: '2025-03-01T10:00:00Z',
}

function makeApi(overrides: Partial<any> = {}) {
  return {
    getBill: vi.fn().mockResolvedValue(baseBill),
    updateBill: vi.fn().mockImplementation((_id: string, patch: any) =>
      Promise.resolve({ ...baseBill, ...patch })
    ),
    ...overrides,
  }
}

describe('useBillForm', () => {
  it('should fetch the bill on load and populate form fields', async () => {
    const api = makeApi()
    const form = useBillForm(api as any)

    await form.load('abc-123')

    expect(api.getBill).toHaveBeenCalledWith('abc-123')
    expect(form.values.supplier).toBe('Acme')
    expect(form.values.totalAmount).toBe(99.9)
    expect(form.isDirty.value).toBe(false)
  })

  it('should mark the form as dirty when a field changes', async () => {
    const form = useBillForm(makeApi() as any)
    await form.load('abc-123')

    form.values.supplier = 'New Supplier'

    expect(form.isDirty.value).toBe(true)
    expect(form.dirtyFields.value).toContain('supplier')
  })

  it('should block save with validation errors when required fields are empty', async () => {
    const api = makeApi()
    const form = useBillForm(api as any)
    await form.load('abc-123')
    form.values.supplier = ''

    const ok = await form.save()

    expect(ok).toBe(false)
    expect(form.errors.value.supplier).toBeTruthy()
    expect(api.updateBill).not.toHaveBeenCalled()
  })

  it('should PATCH only the dirty fields and reset dirty state on success', async () => {
    const api = makeApi()
    const form = useBillForm(api as any)
    await form.load('abc-123')
    form.values.supplier = 'Updated'
    form.values.totalAmount = 150

    const ok = await form.save()

    expect(ok).toBe(true)
    expect(api.updateBill).toHaveBeenCalledWith('abc-123', {
      supplier: 'Updated',
      totalAmount: 150,
    })
    expect(form.isDirty.value).toBe(false)
    expect(form.savedAt.value).not.toBeNull()
  })

  it('should noop save when nothing is dirty', async () => {
    const api = makeApi()
    const form = useBillForm(api as any)
    await form.load('abc-123')

    const ok = await form.save()

    expect(ok).toBe(true)
    expect(api.updateBill).not.toHaveBeenCalled()
  })

  it('should expose a friendly error when updateBill fails', async () => {
    const api = makeApi({
      updateBill: vi.fn().mockRejectedValue(new ApiError('VALIDATION_FAILED', 'raw', 400)),
    })
    const form = useBillForm(api as any)
    await form.load('abc-123')
    form.values.supplier = 'X'

    const ok = await form.save()

    expect(ok).toBe(false)
    expect(form.submitError.value?.code).toBe('VALIDATION_FAILED')
  })
})
