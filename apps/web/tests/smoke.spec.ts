import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

describe('smoke', () => {
  it('should render a component with a tailwind class', () => {
    const Stub = defineComponent({
      setup: () => () => h('span', { class: 'text-red-500' }, 'hello'),
    })
    const wrapper = mount(Stub)
    expect(wrapper.text()).toBe('hello')
    expect(wrapper.classes()).toContain('text-red-500')
  })
})
