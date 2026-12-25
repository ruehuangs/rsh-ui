import { h } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Button from '../src/button.vue'
import ButtonGroup from '../src/button-group.vue'

describe('Button', () => {
  it('renders type class', () => {
    const wrapper = mount(Button, { props: { type: 'primary' } })
    expect(wrapper.classes()).toContain('rsh-button')
    expect(wrapper.classes()).toContain('rsh-button--primary')
  })

  it('renders default slot', () => {
    const wrapper = mount(Button, { slots: { default: 'Hello' } })
    expect(wrapper.text()).toBe('Hello')
  })

  it('emits click', async () => {
    const wrapper = mount(Button)
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('does not emit click when disabled', async () => {
    const wrapper = mount(Button, { props: { disabled: true } })
    await wrapper.trigger('click')
    expect(wrapper.classes()).toContain('is-disabled')
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('does not emit click when loading', async () => {
    const wrapper = mount(Button, { props: { loading: true } })
    await wrapper.trigger('click')
    expect(wrapper.classes()).toContain('is-loading')
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('inherits size/type from group', () => {
    const wrapper = mount(ButtonGroup, {
      props: { size: 'small', type: 'success' },
      slots: { default: () => h(Button, null, () => 'A') },
    })
    const btn = wrapper.find('.rsh-button')
    expect(btn.classes()).toContain('rsh-button--small')
    expect(btn.classes()).toContain('rsh-button--success')
  })
})
