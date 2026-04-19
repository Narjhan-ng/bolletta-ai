import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ref } from 'vue'
import { useFilePreview } from '../../app/composables/useFilePreview'

describe('useFilePreview', () => {
  let createObjectURL: ReturnType<typeof vi.fn>
  let revokeObjectURL: ReturnType<typeof vi.fn>

  beforeEach(() => {
    createObjectURL = vi.fn(() => 'blob:mock-url')
    revokeObjectURL = vi.fn()
    // @ts-expect-error happy-dom provides URL globally
    URL.createObjectURL = createObjectURL
    // @ts-expect-error
    URL.revokeObjectURL = revokeObjectURL
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should expose null fields when file ref is null', () => {
    const file = ref<File | null>(null)
    const preview = useFilePreview(file)

    expect(preview.thumbnailUrl.value).toBeNull()
    expect(preview.iconKey.value).toBeNull()
    expect(preview.sizeLabel.value).toBeNull()
  })

  it('should generate a thumbnail URL for image files', () => {
    const file = ref<File | null>(
      new File([new Uint8Array([1, 2, 3])], 'foto.png', { type: 'image/png' })
    )
    const preview = useFilePreview(file)

    expect(preview.iconKey.value).toBe('image')
    expect(preview.thumbnailUrl.value).toBe('blob:mock-url')
    expect(createObjectURL).toHaveBeenCalledTimes(1)
  })

  it('should NOT generate a thumbnail for PDF files', () => {
    const file = ref<File | null>(
      new File([new Uint8Array([1, 2, 3])], 'doc.pdf', { type: 'application/pdf' })
    )
    const preview = useFilePreview(file)

    expect(preview.iconKey.value).toBe('pdf')
    expect(preview.thumbnailUrl.value).toBeNull()
    expect(createObjectURL).not.toHaveBeenCalled()
  })

  it('should format size in KB for small files and MB for larger ones', () => {
    const small = ref<File | null>(new File([new Uint8Array(2048)], 'a.pdf', { type: 'application/pdf' }))
    const big = ref<File | null>(new File([new Uint8Array(3 * 1024 * 1024)], 'b.pdf', { type: 'application/pdf' }))

    expect(useFilePreview(small).sizeLabel.value).toMatch(/KB/)
    expect(useFilePreview(big).sizeLabel.value).toMatch(/MB/)
  })

  it('should revoke previous thumbnail when file changes', async () => {
    const file = ref<File | null>(
      new File([new Uint8Array([1])], 'a.png', { type: 'image/png' })
    )
    const preview = useFilePreview(file)
    expect(preview.thumbnailUrl.value).toBe('blob:mock-url')

    file.value = new File([new Uint8Array([2])], 'b.png', { type: 'image/png' })
    await Promise.resolve()

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
    expect(createObjectURL).toHaveBeenCalledTimes(2)
  })
})
