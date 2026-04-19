import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import FilePreview from '../../app/components/FilePreview.vue'

describe('FilePreview', () => {
  beforeEach(() => {
    // @ts-expect-error
    URL.createObjectURL = vi.fn(() => 'blob:mock-url')
    // @ts-expect-error
    URL.revokeObjectURL = vi.fn()
  })

  it('should render file name and formatted size', () => {
    const file = new File([new Uint8Array(2048)], 'bolletta.pdf', { type: 'application/pdf' })
    const w = mount(FilePreview, { props: { file } })

    expect(w.text()).toContain('bolletta.pdf')
    expect(w.text()).toMatch(/KB|MB/)
  })

  it('should render an image thumbnail for image files', () => {
    const file = new File([new Uint8Array([1])], 'foto.png', { type: 'image/png' })
    const w = mount(FilePreview, { props: { file } })

    const img = w.find('img[data-test="file-thumbnail"]')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('blob:mock-url')
  })

  it('should render a document icon (not an img) for PDF files', () => {
    const file = new File([new Uint8Array([1])], 'doc.pdf', { type: 'application/pdf' })
    const w = mount(FilePreview, { props: { file } })

    expect(w.find('img[data-test="file-thumbnail"]').exists()).toBe(false)
    expect(w.find('[data-test="file-icon-pdf"]').exists()).toBe(true)
  })

  it('should emit "remove" when the remove button is clicked', async () => {
    const file = new File([new Uint8Array([1])], 'x.pdf', { type: 'application/pdf' })
    const w = mount(FilePreview, { props: { file } })

    await w.find('[data-test="remove-file"]').trigger('click')
    expect(w.emitted('remove')).toHaveLength(1)
  })
})
