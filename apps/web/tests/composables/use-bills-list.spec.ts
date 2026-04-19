import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useBillsList } from '../../app/composables/useBillsList'

const fakeBill = {
  id: '11111111-2222-3333-4444-555555555555',
  type: 'electricity',
  supplier: 'Acme',
  customerName: null,
  podPdr: null,
  periodStart: '2025-01-01',
  periodEnd: '2025-02-28',
  consumption: null,
  consumptionUnit: null,
  totalAmount: 42.5,
  dueDate: '2025-03-15',
  invoiceNumber: null,
  sourceFilePath: 'storage/bills/x.pdf',
  sourceMimeType: 'application/pdf',
  extractionModel: 'gemini-2.5-flash',
  extractionCostEur: 0.001,
  rawExtraction: {},
  createdAt: '2025-03-10T10:00:00Z',
  updatedAt: '2025-03-10T10:00:00Z',
} as any

function makeApi(response: any = { data: [fakeBill], meta: { total: 1, page: 1, perPage: 20 } }) {
  return {
    listBills: vi.fn(async (_filters: any) => response),
  }
}

describe('useBillsList', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('should fetch with default page=1 perPage=20 on load and populate bills', async () => {
    const api = makeApi()

    const list = useBillsList(api as any)
    await list.load()

    expect(api.listBills).toHaveBeenCalledTimes(1)
    expect(api.listBills).toHaveBeenCalledWith({ page: 1, perPage: 20 })
    expect(list.bills.value).toHaveLength(1)
    expect(list.total.value).toBe(1)
  })

  it('should include type and supplier in query when filters are set', async () => {
    const api = makeApi()
    const list = useBillsList(api as any)

    list.filters.type = 'gas'
    list.filters.supplier = 'Enel'
    await list.load()

    expect(api.listBills).toHaveBeenCalledWith({
      type: 'gas',
      supplier: 'Enel',
      page: 1,
      perPage: 20,
    })
  })

  it('should debounce supplier changes by 300ms and fetch only once', async () => {
    const api = makeApi()
    const list = useBillsList(api as any)
    await list.load()
    api.listBills.mockClear()

    list.setSupplier('A')
    list.setSupplier('Ac')
    list.setSupplier('Acme')
    expect(api.listBills).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(299)
    expect(api.listBills).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(api.listBills).toHaveBeenCalledTimes(1)
    expect(api.listBills).toHaveBeenCalledWith(
      expect.objectContaining({ supplier: 'Acme', page: 1 })
    )
  })

  it('should fetch immediately and reset page to 1 when type is changed', async () => {
    const api = makeApi({ data: [fakeBill], meta: { total: 100, page: 3, perPage: 20 } })
    const list = useBillsList(api as any)
    await list.load()
    list.page.value = 3
    api.listBills.mockClear()

    await list.setType('gas')

    expect(api.listBills).toHaveBeenCalledTimes(1)
    expect(api.listBills).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'gas', page: 1 })
    )
    expect(list.page.value).toBe(1)
  })

  it('should advance to next page on nextPage() and refetch', async () => {
    const api = makeApi({ data: [fakeBill], meta: { total: 50, page: 1, perPage: 20 } })
    const list = useBillsList(api as any)
    await list.load()
    api.listBills.mockClear()

    await list.nextPage()

    expect(list.page.value).toBe(2)
    expect(api.listBills).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }))
  })

  it('should not advance past the last page based on meta.total', async () => {
    const api = makeApi({ data: [fakeBill], meta: { total: 20, page: 1, perPage: 20 } })
    const list = useBillsList(api as any)
    await list.load()
    api.listBills.mockClear()

    expect(list.hasNext.value).toBe(false)
    await list.nextPage()

    expect(api.listBills).not.toHaveBeenCalled()
    expect(list.page.value).toBe(1)
  })

  it('should not go below page 1 on prevPage()', async () => {
    const api = makeApi({ data: [fakeBill], meta: { total: 100, page: 1, perPage: 20 } })
    const list = useBillsList(api as any)
    await list.load()
    api.listBills.mockClear()

    expect(list.hasPrev.value).toBe(false)
    await list.prevPage()

    expect(api.listBills).not.toHaveBeenCalled()
    expect(list.page.value).toBe(1)
  })

  it('should toggle loading true during fetch and false after', async () => {
    let resolve: any
    const api = {
      listBills: vi.fn(
        () =>
          new Promise((r) => {
            resolve = r
          })
      ),
    }
    const list = useBillsList(api as any)

    const p = list.load()
    expect(list.loading.value).toBe(true)
    resolve({ data: [], meta: { total: 0, page: 1, perPage: 20 } })
    await p

    expect(list.loading.value).toBe(false)
  })

  it('should expose isEmpty=true only after a load that returned no data', async () => {
    const api = makeApi({ data: [], meta: { total: 0, page: 1, perPage: 20 } })
    const list = useBillsList(api as any)

    expect(list.isEmpty.value).toBe(false)
    await list.load()

    expect(list.isEmpty.value).toBe(true)
  })

  it('should set error and keep loading=false when listBills rejects', async () => {
    const api = {
      listBills: vi.fn().mockRejectedValue(new Error('boom')),
    }
    const list = useBillsList(api as any)

    await list.load()

    expect(list.error.value).toBeTruthy()
    expect(list.loading.value).toBe(false)
  })
})
