import { describe, it, expect, vi } from 'vitest'
import { useUploadFlow } from '../../app/composables/useUploadFlow'
import { ApiError } from '../../app/composables/createBillsApi'

function makeFile(name = 'bill.pdf', mime = 'application/pdf') {
  return new File(['x'], name, { type: mime })
}

describe('useUploadFlow', () => {
  it('should reject file with invalid mime without calling the API', () => {
    const upload = vi.fn()
    const nav = vi.fn()
    const flow = useUploadFlow({ uploadBill: upload } as any, nav)

    const bad = makeFile('foo.txt', 'text/plain')
    flow.selectFile(bad)

    expect(flow.error.value?.code).toBe('INVALID_MIME')
    expect(flow.file.value).toBeNull()
    expect(upload).not.toHaveBeenCalled()
  })

  it('should reject files larger than 10MB without calling the API', () => {
    const upload = vi.fn()
    const nav = vi.fn()
    const flow = useUploadFlow({ uploadBill: upload } as any, nav)

    const big = new File([new Uint8Array(11 * 1024 * 1024)], 'big.pdf', {
      type: 'application/pdf',
    })
    flow.selectFile(big)

    expect(flow.error.value?.code).toBe('FILE_TOO_LARGE')
    expect(flow.file.value).toBeNull()
  })

  it('should store the file when mime and size are valid', () => {
    const flow = useUploadFlow({ uploadBill: vi.fn() } as any, vi.fn())

    flow.selectFile(makeFile())

    expect(flow.file.value).not.toBeNull()
    expect(flow.error.value).toBeNull()
  })

  it('should set loading, call uploadBill and navigate to /bills/:id on success', async () => {
    const bill = { id: 'abc-123' } as any
    const upload = vi.fn().mockResolvedValue(bill)
    const nav = vi.fn()
    const flow = useUploadFlow({ uploadBill: upload } as any, nav)
    flow.selectFile(makeFile())

    const p = flow.extract()
    expect(flow.loading.value).toBe(true)
    await p

    expect(upload).toHaveBeenCalledWith(flow.file.value)
    expect(nav).toHaveBeenCalledWith('/bills/abc-123')
    expect(flow.loading.value).toBe(false)
  })

  it('should map ApiError code to a user-friendly message on failure', async () => {
    const upload = vi.fn().mockRejectedValue(new ApiError('NOT_A_BILL', 'raw', 422))
    const flow = useUploadFlow({ uploadBill: upload } as any, vi.fn())
    flow.selectFile(makeFile())

    await flow.extract()

    expect(flow.error.value?.code).toBe('NOT_A_BILL')
    expect(flow.error.value?.message).toMatch(/bolletta|non sembra/i)
    expect(flow.loading.value).toBe(false)
  })

  it('should reset file and error when clear() is called after a failed extract (retry flow)', async () => {
    const upload = vi.fn().mockRejectedValue(new ApiError('MODEL_ERROR', 'raw', 502))
    const flow = useUploadFlow({ uploadBill: upload } as any, vi.fn())
    flow.selectFile(makeFile())
    await flow.extract()
    expect(flow.error.value?.code).toBe('MODEL_ERROR')

    flow.clear()

    expect(flow.file.value).toBeNull()
    expect(flow.error.value).toBeNull()
  })

  it('should ignore extract() when no file is selected', async () => {
    const upload = vi.fn()
    const flow = useUploadFlow({ uploadBill: upload } as any, vi.fn())

    await flow.extract()

    expect(upload).not.toHaveBeenCalled()
  })
})
