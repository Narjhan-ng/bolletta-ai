import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useClipboard } from '../../app/composables/useClipboard'

describe('useClipboard', () => {
  let writeText: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should write text to the system clipboard and set copied=true', async () => {
    const { copy, copied } = useClipboard()

    await copy('hello')

    expect(writeText).toHaveBeenCalledWith('hello')
    expect(copied.value).toBe(true)
  })

  it('should reset copied to false after the reset delay', async () => {
    const { copy, copied } = useClipboard({ resetMs: 1500 })

    await copy('hi')
    expect(copied.value).toBe(true)

    vi.advanceTimersByTime(1600)
    expect(copied.value).toBe(false)
  })

  it('should swallow clipboard errors and keep copied=false', async () => {
    writeText.mockRejectedValueOnce(new Error('denied'))
    const { copy, copied } = useClipboard()

    await copy('x')

    expect(copied.value).toBe(false)
  })
})
