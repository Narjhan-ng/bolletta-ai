import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import JsonViewer from '../../app/components/JsonViewer.vue'

describe('JsonViewer', () => {
  it('should render a primitive string value', () => {
    const w = mount(JsonViewer, { props: { data: 'hello' } })
    expect(w.text()).toContain('hello')
  })

  it('should render primitive number, boolean and null', () => {
    expect(mount(JsonViewer, { props: { data: 42 } }).text()).toContain('42')
    expect(mount(JsonViewer, { props: { data: true } }).text()).toContain('true')
    expect(mount(JsonViewer, { props: { data: null } }).text()).toContain('null')
  })

  it('should render object keys and values', () => {
    const w = mount(JsonViewer, { props: { data: { supplier: 'Acme', total: 42 } } })

    expect(w.text()).toContain('supplier')
    expect(w.text()).toContain('Acme')
    expect(w.text()).toContain('total')
    expect(w.text()).toContain('42')
  })

  it('should render array items', () => {
    const w = mount(JsonViewer, { props: { data: ['foo', 'bar'] } })

    expect(w.text()).toContain('foo')
    expect(w.text()).toContain('bar')
  })

  it('should hide nested children after the toggle is clicked', async () => {
    const w = mount(JsonViewer, {
      props: { data: { detail: { voce: 'Energia' } } },
    })

    expect(w.text()).toContain('Energia')

    await w.find('[data-test="json-toggle"]').trigger('click')

    expect(w.text()).not.toContain('Energia')
  })

  it('should re-show nested children after a second toggle click', async () => {
    const w = mount(JsonViewer, {
      props: { data: { detail: { voce: 'Energia' } } },
    })
    const toggle = w.find('[data-test="json-toggle"]')

    await toggle.trigger('click')
    expect(w.text()).not.toContain('Energia')

    await toggle.trigger('click')
    expect(w.text()).toContain('Energia')
  })
})
