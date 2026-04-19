import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BillsTable from '../../app/components/BillsTable.vue'

const bills = [
  {
    id: 'id-1',
    type: 'electricity',
    supplier: 'Acme Energia',
    customerName: 'Mario',
    podPdr: null,
    periodStart: '2025-01-01',
    periodEnd: '2025-02-28',
    consumption: 120,
    consumptionUnit: 'kWh',
    totalAmount: 42.5,
    dueDate: '2025-03-15',
    invoiceNumber: null,
    sourceFilePath: 'x',
    sourceMimeType: 'application/pdf',
    extractionModel: 'gemini-2.5-flash',
    extractionCostEur: 0.001,
    rawExtraction: {},
    createdAt: '2025-03-10T10:00:00Z',
    updatedAt: '2025-03-10T10:00:00Z',
  },
  {
    id: 'id-2',
    type: 'gas',
    supplier: 'Loomen Gas',
    customerName: null,
    podPdr: null,
    periodStart: null,
    periodEnd: null,
    consumption: null,
    consumptionUnit: null,
    totalAmount: 99,
    dueDate: null,
    invoiceNumber: null,
    sourceFilePath: 'y',
    sourceMimeType: 'application/pdf',
    extractionModel: 'gemini-2.5-flash',
    extractionCostEur: 0.001,
    rawExtraction: {},
    createdAt: '2025-03-12T10:00:00Z',
    updatedAt: '2025-03-12T10:00:00Z',
  },
] as any

describe('BillsTable', () => {
  it('should render one row per bill with supplier visible', () => {
    const w = mount(BillsTable, { props: { bills } })

    const rows = w.findAll('[data-test="bill-row"]')
    expect(rows).toHaveLength(2)
    expect(w.text()).toContain('Acme Energia')
    expect(w.text()).toContain('Loomen Gas')
  })

  it('should show a type badge Luce for electricity and Gas for gas', () => {
    const w = mount(BillsTable, { props: { bills } })

    expect(w.text()).toContain('Luce')
    expect(w.text()).toContain('Gas')
  })

  it('should emit select with the bill id when a row is clicked', async () => {
    const w = mount(BillsTable, { props: { bills } })

    await w.findAll('[data-test="bill-row"]')[0]!.trigger('click')

    expect(w.emitted('select')?.[0]).toEqual(['id-1'])
  })

  it('should render no rows when bills is empty', () => {
    const w = mount(BillsTable, { props: { bills: [] } })

    expect(w.findAll('[data-test="bill-row"]')).toHaveLength(0)
  })
})
