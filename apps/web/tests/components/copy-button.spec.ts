import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import CopyButton from '../../app/components/CopyButton.vue'

describe('CopyButton', () => {
  let writeText: ReturnType<typeof vi.fn>

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
  })

  it('should write the given text to the clipboard on click', async () => {
    const w = mount(CopyButton, { props: { text: '{"a":1}' } })

    await w.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('{"a":1}')
  })

  it('should swap the label to "Copiato!" after clicking', async () => {
    const w = mount(CopyButton, { props: { text: 'hi' } })

    expect(w.text()).toMatch(/copia/i)
    await w.trigger('click')
    await flushPromises()

    expect(w.text()).toMatch(/copiato/i)
  })
})
