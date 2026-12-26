import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PrismWall from '../src/prism-wall.vue'
import { wallSize } from '../src/scene'

describe('PrismWall', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders the block class and sizes itself by the wall ratio', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(PrismWall, { props: { rows: 4, columns: 8 } })
    expect(wrapper.classes()).toContain('rsh-prism-wall')
    const { width, height } = wallSize(4, 8)
    expect(wrapper.attributes('style')).toContain(
      `aspect-ratio: ${width} / ${height}`
    )
  })

  it('shows the fallback slot when WebGL is not available', async () => {
    // happy-dom 没有 WebGL
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(PrismWall, {
      slots: { fallback: '<p class="no-webgl">no webgl</p>' },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.no-webgl').exists()).toBe(true)
    expect(wrapper.find('canvas').attributes('style')).toContain(
      'display: none'
    )
    expect(error).toHaveBeenCalled()
  })
})
