import type { BillFormInput } from '@bolletta/shared'

export type BillRecord = {
  id: string
  type: 'electricity' | 'gas'
  supplier: string
  customerName: string | null
  podPdr: string | null
  periodStart: string | null
  periodEnd: string | null
  consumption: number | null
  consumptionUnit: 'kWh' | 'Smc' | null
  totalAmount: number | null
  dueDate: string | null
  invoiceNumber: string | null
  sourceFilePath: string
  sourceMimeType: string
  extractionModel: string
  extractionCostEur: number
  rawExtraction: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export type ListResponse<T> = {
  data: T[]
  meta: { total: number; page: number; perPage: number }
}

export type ListFilters = {
  type?: 'electricity' | 'gas'
  supplier?: string
  page?: number
  perPage?: number
}

export class ApiError extends Error {
  code: string
  status: number
  details?: unknown
  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message)
    this.code = code
    this.status = status
    this.details = details
    this.name = 'ApiError'
  }
}

type FetchOptions = {
  method?: string
  body?: unknown
  query?: Record<string, unknown>
}

type FetchLike = <T = unknown>(url: string, opts?: FetchOptions) => Promise<T>

function toApiError(err: unknown): ApiError {
  const e = err as { status?: number; statusCode?: number; data?: unknown; message?: string }
  const status = e?.status ?? e?.statusCode ?? 0
  const body = e?.data
  if (body && typeof body === 'object' && 'error' in body) {
    const errObj = (body as { error?: { code?: string; message?: string; details?: unknown } }).error
    if (errObj?.code) {
      return new ApiError(errObj.code, errObj.message ?? 'Request failed', status, errObj.details)
    }
  }
  return new ApiError('UNKNOWN', e?.message ?? 'Request failed', status, body)
}

export function createBillsApi(baseUrl: string, fetchFn: FetchLike) {
  const url = (path: string) => `${baseUrl}${path}`

  async function call<T>(path: string, opts?: FetchOptions): Promise<T> {
    try {
      return await fetchFn<T>(url(path), opts)
    } catch (err) {
      throw toApiError(err)
    }
  }

  function pruneQuery(q: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(q)) {
      if (v !== undefined && v !== null && v !== '') out[k] = v
    }
    return out
  }

  return {
    async uploadBill(file: File): Promise<BillRecord> {
      const form = new FormData()
      form.append('file', file)
      const res = await call<{ data: BillRecord }>('/bills', { method: 'POST', body: form })
      return res.data
    },

    async getBill(id: string): Promise<BillRecord> {
      const res = await call<{ data: BillRecord }>(`/bills/${id}`)
      return res.data
    },

    async updateBill(id: string, patch: Partial<BillFormInput>): Promise<BillRecord> {
      const res = await call<{ data: BillRecord }>(`/bills/${id}`, {
        method: 'PATCH',
        body: patch,
      })
      return res.data
    },

    async listBills(filters: ListFilters): Promise<ListResponse<BillRecord>> {
      return call<ListResponse<BillRecord>>('/bills', { query: pruneQuery(filters) })
    },

    downloadRawUrl(id: string): string {
      return url(`/bills/${id}/raw`)
    },
  }
}

export type BillsApi = ReturnType<typeof createBillsApi>
