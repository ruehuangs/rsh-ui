import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { formatPrismDate, useNow } from '../src/clock'

describe('formatPrismDate', () => {
  const d = new Date(2026, 0, 5, 9, 7, 3) // 2026-01-05 09:07:03（本地时间）

  it('formats every token', () => {
    expect(formatPrismDate(d, 'YYYY-MM-DD HH:mm:ss')).toBe(
      '2026-01-05 09:07:03'
    )
    expect(formatPrismDate(d, 'YY/M/D H:m:s')).toBe('26/1/5 9:7:3')
    expect(formatPrismDate(new Date(2026, 0, 5, 0, 30), 'hh:mm A')).toBe(
      '12:30 AM'
    )
    expect(formatPrismDate(new Date(2026, 0, 5, 15, 0), 'h A')).toBe('3 PM')
  })

  it('keeps [escaped] text as is', () => {
    expect(formatPrismDate(d, '[TODAY] MM.DD')).toBe('TODAY 01.05')
  })

  it('accepts timestamps and strings, returns empty for invalid dates', () => {
    expect(formatPrismDate(d.getTime(), 'YYYY')).toBe('2026')
    expect(formatPrismDate('not a date', 'YYYY')).toBe('')
  })
})

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 26, 9, 59, 58, 400))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const mountClock = (active = ref(true)) => {
    let now!: ReturnType<typeof useNow>
    const wrapper = mount(
      defineComponent({
        setup() {
          now = useNow(active)
          return () => h('span', formatPrismDate(now.value, 'HH:mm:ss'))
        },
      })
    )
    return { wrapper, active, now: () => now.value }
  }

  // 注意：happy-dom 自己也会挂定时器，不能用 vi.getTimerCount() 判断
  it('ticks on each whole second and stops on unmount', async () => {
    const { wrapper, now } = mountClock()
    expect(wrapper.text()).toBe('09:59:58')

    // 离下一个整秒还有 600ms
    await vi.advanceTimersByTimeAsync(610)
    expect(wrapper.text()).toBe('09:59:59')
    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.text()).toBe('10:00:00')

    wrapper.unmount()
    const last = now().getTime()
    await vi.advanceTimersByTimeAsync(3000)
    expect(now().getTime()).toBe(last)
  })

  it('does not tick while inactive', async () => {
    const { wrapper, active } = mountClock(ref(false))
    await vi.advanceTimersByTimeAsync(3000)
    expect(wrapper.text()).toBe('09:59:58')

    active.value = true
    await nextTick()
    expect(wrapper.text()).toBe('10:00:01')
    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.text()).toBe('10:00:02')
  })
})
