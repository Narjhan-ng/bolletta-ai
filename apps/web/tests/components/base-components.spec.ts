import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Button from '../../app/components/Button.vue'
import Alert from '../../app/components/Alert.vue'
import FormField from '../../app/components/FormField.vue'

describe('Button', () => {
  it('should render slot text and emit click when not disabled', async () => {
    const w = mount(Button, { slots: { default: 'Salva' } })

    expect(w.text()).toContain('Salva')
    await w.trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
  })

  it('should not emit click when loading is true', async () => {
    const w = mount(Button, { props: { loading: true }, slots: { default: 'Estrai' } })

    await w.trigger('click')

    expect(w.emitted('click')).toBeUndefined()
    expect(w.attributes('disabled')).toBeDefined()
  })

  it('should show a loading indicator when loading is true', () => {
    const w = mount(Button, { props: { loading: true }, slots: { default: 'Go' } })

    expect(w.text().toLowerCase()).toMatch(/caricamento|loading|\.\.\./)
  })

  it('should render an animated svg spinner when loading (not ellipsis text)', () => {
    const w = mount(Button, { props: { loading: true }, slots: { default: 'Go' } })

    const svg = w.find('[data-test="btn-spinner"]')
    expect(svg.exists()).toBe(true)
    expect(svg.attributes('aria-hidden')).toBe('true')
  })

  it('should apply success variant class', () => {
    const w = mount(Button, { props: { variant: 'success' }, slots: { default: 'Salva' } })
    const cls = w.classes().join(' ')
    expect(cls).toMatch(/emerald|green|success/)
  })

  it('should apply danger variant class', () => {
    const w = mount(Button, { props: { variant: 'danger' }, slots: { default: 'Elimina' } })
    const cls = w.classes().join(' ')
    expect(cls).toMatch(/red|rose|danger/)
  })

  it('should apply smaller padding when size=sm', () => {
    const wMd = mount(Button, { slots: { default: 'M' } })
    const wSm = mount(Button, { props: { size: 'sm' }, slots: { default: 'S' } })

    const mdCls = wMd.classes().join(' ')
    const smCls = wSm.classes().join(' ')
    expect(smCls).not.toBe(mdCls)
    expect(smCls).toMatch(/px-(2|2\.5|3)\b/)
  })
})

describe('Alert', () => {
  it('should render message slot', () => {
    const w = mount(Alert, { props: { variant: 'error' }, slots: { default: 'Qualcosa è andato storto' } })

    expect(w.text()).toContain('Qualcosa è andato storto')
  })

  it('should apply variant-specific class for error', () => {
    const w = mount(Alert, { props: { variant: 'error' }, slots: { default: 'x' } })

    const cls = w.classes().join(' ')
    expect(cls).toMatch(/red|error/)
  })

  it('should apply variant-specific class for success', () => {
    const w = mount(Alert, { props: { variant: 'success' }, slots: { default: 'ok' } })

    const cls = w.classes().join(' ')
    expect(cls).toMatch(/green|success|emerald/)
  })
})

describe('FormField', () => {
  it('should render label and slot (the input)', () => {
    const w = mount(FormField, {
      props: { label: 'Fornitore' },
      slots: { default: '<input data-test="field-input" />' },
    })

    expect(w.text()).toContain('Fornitore')
    expect(w.find('[data-test="field-input"]').exists()).toBe(true)
  })

  it('should render error message when error prop is set', () => {
    const w = mount(FormField, {
      props: { label: 'POD', error: 'Campo obbligatorio' },
      slots: { default: '<input />' },
    })

    expect(w.text()).toContain('Campo obbligatorio')
  })

  it('should NOT render any error node when error is empty', () => {
    const w = mount(FormField, {
      props: { label: 'POD' },
      slots: { default: '<input />' },
    })

    expect(w.find('[data-test="field-error"]').exists()).toBe(false)
  })
})
