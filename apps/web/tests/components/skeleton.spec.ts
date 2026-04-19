import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Skeleton from '../../app/components/Skeleton.vue'

describe('Skeleton', () => {
  it('should render 3 lines by default', () => {
    const w = mount(Skeleton)
    expect(w.findAll('[data-test="skeleton-line"]')).toHaveLength(3)
  })

  it('should render the requested number of lines', () => {
    const w = mount(Skeleton, { props: { lines: 5 } })
    expect(w.findAll('[data-test="skeleton-line"]')).toHaveLength(5)
  })

  it('should apply the skeleton class for pulse animation', () => {
    const w = mount(Skeleton, { props: { lines: 1 } })
    const line = w.find('[data-test="skeleton-line"]')
    expect(line.classes()).toContain('skeleton')
  })

  it('should expose a table variant that renders <tr> rows', () => {
    const w = mount(Skeleton, { props: { variant: 'table', lines: 2 } })
    const rows = w.findAll('tr[data-test="skeleton-row"]')
    expect(rows).toHaveLength(2)
  })
})
