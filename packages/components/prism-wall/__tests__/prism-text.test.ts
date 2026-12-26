import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import PrismDate from '../src/prism-date.vue'
import PrismText from '../src/prism-text.vue'
import PrismTime from '../src/prism-time.vue'
import PrismWall from '../src/prism-wall.vue'
import { layoutPrismText } from '../src/text'

// happy-dom 没有 WebGL，PrismWall 会打印错误并显示 fallback
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('PrismText', () => {
  it('lays out text and passes other props to the wall', () => {
    const wrapper = mount(PrismText, {
      props: {
        text: 'Hi',
        colors: ['#000000', '#ffffff', '#ff0000'],
        duration: 0,
      },
    })
    const wall = wrapper.findComponent(PrismWall)
    const layout = layoutPrismText('Hi')
    expect(wall.props('rows')).toBe(layout.rows)
    expect(wall.props('columns')).toBe(layout.columns)
    expect(wall.props('pattern')).toEqual(layout.faces)
    expect(wall.props('colors')).toEqual(['#000000', '#ffffff', '#ff0000'])
    expect(wall.props('duration')).toBe(0)
    expect(wall.attributes('role')).toBe('img')
    expect(wall.attributes('aria-label')).toBe('HI')
  })

  it('respects a fixed size and truncates', () => {
    const wrapper = mount(PrismText, {
      props: { text: 'ABCDEFGH', rows: 5, columns: 15 },
    })
    const wall = wrapper.findComponent(PrismWall)
    expect(wall.props('rows')).toBe(5)
    expect(wall.props('columns')).toBe(15)
    expect(wall.attributes('aria-label')).toBe('ABCD')
  })

  it('forwards the fallback slot', async () => {
    const wrapper = mount(PrismText, {
      props: { text: '1' },
      slots: { fallback: '<p class="no-webgl">1</p>' },
    })
    // PrismWall 挂载后才发现没有 WebGL，下一帧显示 fallback
    await nextTick()
    expect(wrapper.find('.no-webgl').exists()).toBe(true)
  })
})

describe('PrismDate / PrismTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 26, 9, 59, 58, 400))
  })

  const label = (wrapper: ReturnType<typeof mount>) =>
    wrapper.findComponent(PrismWall).attributes('aria-label')

  it('shows today as YYYY-MM-DD by default', () => {
    const wrapper = mount(PrismDate)
    expect(label(wrapper)).toBe('2026-12-26')
    const wall = wrapper.findComponent(PrismWall)
    expect([wall.props('columns'), wall.props('rows')]).toEqual([41, 7])
  })

  it('formats a fixed value with a custom format', () => {
    const wrapper = mount(PrismDate, {
      props: { value: new Date(2027, 1, 3), format: 'DD/MM/YY' },
    })
    expect(label(wrapper)).toBe('03/02/27')
  })

  it('follows the clock every second', async () => {
    const wrapper = mount(PrismTime)
    expect(label(wrapper)).toBe('09:59:58')
    await vi.advanceTimersByTimeAsync(610)
    expect(label(wrapper)).toBe('09:59:59')
    await vi.advanceTimersByTimeAsync(1000)
    expect(label(wrapper)).toBe('10:00:00')
    // 时间组件的动画默认能在 1 秒内转完
    const wall = wrapper.findComponent(PrismWall)
    expect(wall.props('duration')).toBe(350)
    expect(wall.props('stagger')).toBe(15)
  })

  it('stays still when value is given', async () => {
    const wrapper = mount(PrismTime, {
      props: { value: new Date(2026, 0, 1, 8, 5, 0), format: 'HH:mm' },
    })
    await vi.advanceTimersByTimeAsync(5000)
    expect(label(wrapper)).toBe('08:05')
  })
})
