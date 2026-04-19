import { describe, it, expect, vi } from 'vitest'
import { createBillsApi, ApiError } from '../../app/composables/createBillsApi'

class FetchError extends Error {
  data: unknown
  status: number
  statusCode: number
  constructor(status: number, body: unknown) {
    super(`HTTP ${status}`)
    this.status = status
    this.statusCode = status
    this.data = body
  }
}

function mockFetch(resolver: (url: string, opts: any) => any) {
  return vi.fn((url: string, opts: any = {}) => {
    try {
      const result = resolver(url, opts)
      return Promise.resolve(result)
    } catch (e) {
      return Promise.reject(e)
    }
  })
}

const BASE = 'http://api.test/api/v1'

const fakeBill = {
  id: '11111111-2222-3333-4444-555555555555',
  type: 'electricity',
  supplier: 'Acme',
  totalAmount: 42.5,
}

describe('createBillsApi', () => {
  describe('uploadBill', () => {
    it('should POST multipart FormData with file field and return bill data on success', async () => {
      const fetchFn = mockFetch((url, opts) => {
        expect(url).toBe(`${BASE}/bills`)
        expect(opts.method).toBe('POST')
        expect(opts.body).toBeInstanceOf(FormData)
        expect((opts.body as FormData).get('file')).toBeInstanceOf(File)
        return { data: fakeBill }
      })
      const api = createBillsApi(BASE, fetchFn as any)
      const file = new File(['pdfbytes'], 'bill.pdf', { type: 'application/pdf' })

      const result = await api.uploadBill(file)

      expect(result).toEqual(fakeBill)
      expect(fetchFn).toHaveBeenCalledOnce()
    })

    it('should throw ApiError with code INVALID_MIME when API returns 400 INVALID_MIME', async () => {
      const fetchFn = mockFetch(() => {
        throw new FetchError(400, { error: { code: 'INVALID_MIME', message: 'Mime not allowed' } })
      })
      const api = createBillsApi(BASE, fetchFn as any)
      const file = new File(['x'], 'bad.txt', { type: 'text/plain' })

      await expect(api.uploadBill(file)).rejects.toMatchObject({
        code: 'INVALID_MIME',
        status: 400,
      })
    })

    it('should throw ApiError with code NOT_A_BILL when API returns 422 NOT_A_BILL', async () => {
      const fetchFn = mockFetch(() => {
        throw new FetchError(422, {
          error: { code: 'NOT_A_BILL', message: 'Not a bill', details: { reason: 'x' } },
        })
      })
      const api = createBillsApi(BASE, fetchFn as any)
      const file = new File(['x'], 'img.jpg', { type: 'image/jpeg' })

      const err = await api.uploadBill(file).catch((e) => e)
      expect(err).toBeInstanceOf(ApiError)
      expect(err.code).toBe('NOT_A_BILL')
      expect(err.status).toBe(422)
    })

    it('should throw ApiError with code EXTRACTION_FAILED when API returns 422 EXTRACTION_FAILED', async () => {
      const fetchFn = mockFetch(() => {
        throw new FetchError(422, { error: { code: 'EXTRACTION_FAILED', message: 'bad schema' } })
      })
      const api = createBillsApi(BASE, fetchFn as any)
      const file = new File(['x'], 'img.jpg', { type: 'image/jpeg' })

      await expect(api.uploadBill(file)).rejects.toMatchObject({ code: 'EXTRACTION_FAILED' })
    })

    it('should throw ApiError with code UNKNOWN when response has no error code', async () => {
      const fetchFn = mockFetch(() => {
        throw new FetchError(500, 'oops raw text')
      })
      const api = createBillsApi(BASE, fetchFn as any)
      const file = new File(['x'], 'img.jpg', { type: 'image/jpeg' })

      await expect(api.uploadBill(file)).rejects.toMatchObject({ code: 'UNKNOWN', status: 500 })
    })
  })

  describe('getBill', () => {
    it('should GET /bills/:id and return unwrapped data', async () => {
      const fetchFn = mockFetch((url, opts) => {
        expect(url).toBe(`${BASE}/bills/${fakeBill.id}`)
        expect(opts.method ?? 'GET').toBe('GET')
        return { data: fakeBill }
      })
      const api = createBillsApi(BASE, fetchFn as any)

      const result = await api.getBill(fakeBill.id)

      expect(result).toEqual(fakeBill)
    })
  })

  describe('updateBill', () => {
    it('should PATCH /bills/:id with JSON body and return updated bill', async () => {
      const fetchFn = mockFetch((url, opts) => {
        expect(url).toBe(`${BASE}/bills/${fakeBill.id}`)
        expect(opts.method).toBe('PATCH')
        expect(opts.body).toEqual({ supplier: 'New' })
        return { data: { ...fakeBill, supplier: 'New' } }
      })
      const api = createBillsApi(BASE, fetchFn as any)

      const result = await api.updateBill(fakeBill.id, { supplier: 'New' })

      expect(result.supplier).toBe('New')
    })
  })

  describe('listBills', () => {
    it('should GET /bills with query filters and return data + meta', async () => {
      const fetchFn = mockFetch((url, opts) => {
        expect(url).toBe(`${BASE}/bills`)
        expect(opts.query).toEqual({ type: 'electricity', supplier: 'Acme' })
        return { data: [fakeBill], meta: { total: 1, page: 1, perPage: 20 } }
      })
      const api = createBillsApi(BASE, fetchFn as any)

      const result = await api.listBills({ type: 'electricity', supplier: 'Acme' })

      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(1)
    })

    it('should omit undefined filters from query', async () => {
      const fetchFn = mockFetch((_url, opts) => {
        expect(opts.query).toEqual({})
        return { data: [], meta: { total: 0, page: 1, perPage: 20 } }
      })
      const api = createBillsApi(BASE, fetchFn as any)

      await api.listBills({})
    })
  })

  describe('downloadRawUrl', () => {
    it('should return the absolute URL for the raw endpoint', () => {
      const api = createBillsApi(BASE, mockFetch(() => ({})) as any)

      const url = api.downloadRawUrl(fakeBill.id)

      expect(url).toBe(`${BASE}/bills/${fakeBill.id}/raw`)
    })
  })
})
