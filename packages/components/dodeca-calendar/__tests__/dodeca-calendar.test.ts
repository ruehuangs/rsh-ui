import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DodecaCalendar from '../src/dodeca-calendar.vue'

import type { VueWrapper } from '@vue/test-utils'

// happy-dom 没有 WebGL：组件走降级路径，推近时直接显示月视图
const findButton = (wrapper: VueWrapper, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text)!

const title = (wrapper: VueWrapper) =>
  wrapper.find('.rsh-dodeca-calendar__title').text()

describe('DodecaCalendar', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the fallback slot when WebGL is not available', async () => {
    const wrapper = mount(DodecaCalendar, {
      slots: { fallback: '<p class="no-webgl">no webgl</p>' },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('rsh-dodeca-calendar')
    expect(wrapper.find('.no-webgl').exists()).toBe(true)
    expect(wrapper.find('canvas').attributes('style')).toContain(
      'display: none'
    )
    expect(wrapper.classes()).not.toContain('is-draggable')
    expect(wrapper.find('.rsh-dodeca-calendar__panel').exists()).toBe(false)
    expect(console.error).toHaveBeenCalled()
  })

  it('opens the month view for the bound month and date', async () => {
    const wrapper = mount(DodecaCalendar, {
      props: { modelValue: '2027-03-04', month: 3 },
    })
    await wrapper.vm.$nextTick()
    expect(title(wrapper)).toBe('2027 年 3 月')
    const selected = wrapper.findAll('.is-selected')
    expect(selected).toHaveLength(1)
    expect(selected[0].text()).toBe('4')
    // 2027-03-01 是周一：首行没有上月的日期
    const first = wrapper.find('.rsh-dodeca-calendar__cell')
    expect(first.classes()).toContain(
      'rsh-dodeca-calendar__cell--current-month'
    )
  })

  it('selects a date and follows it into the neighbouring month', async () => {
    const wrapper = mount(DodecaCalendar, {
      props: {
        year: 2027,
        month: 1,
        'onUpdate:modelValue': (date: Date) =>
          wrapper.setProps({ modelValue: date }),
      },
    })
    await wrapper.vm.$nextTick()
    const cells = wrapper.findAll('.rsh-dodeca-calendar__cell')
    // 首行前 4 格是 2026-12-28 ~ 31
    expect(cells[0].classes()).toContain(
      'rsh-dodeca-calendar__cell--prev-month'
    )

    await cells[10].trigger('click')
    const [[picked]] = wrapper.emitted('update:modelValue') as [Date][]
    expect([picked.getFullYear(), picked.getMonth(), picked.getDate()]).toEqual(
      [2027, 0, 7]
    )
    expect(wrapper.find('.is-selected').text()).toBe('7')

    await wrapper.findAll('.rsh-dodeca-calendar__cell')[0].trigger('click')
    expect(title(wrapper)).toBe('2026 年 12 月')
    expect(wrapper.emitted('update:year')).toEqual([[2026]])
    expect(wrapper.emitted('update:month')).toEqual([[12]])
    expect(wrapper.find('.is-selected').text()).toBe('28')
  })

  it('navigates months and jumps to today', async () => {
    const wrapper = mount(DodecaCalendar, { props: { year: 2027, month: 12 } })
    await wrapper.vm.$nextTick()
    await findButton(wrapper, '下个月').trigger('click')
    expect(title(wrapper)).toBe('2028 年 1 月')
    await findButton(wrapper, '上个月').trigger('click')
    await findButton(wrapper, '上个月').trigger('click')
    expect(title(wrapper)).toBe('2027 年 11 月')

    await findButton(wrapper, '今天').trigger('click')
    const now = new Date()
    expect(title(wrapper)).toBe(
      `${now.getFullYear()} 年 ${now.getMonth() + 1} 月`
    )
    const picked = (wrapper.emitted('update:modelValue') as [Date][]).at(-1)![0]
    expect(picked.toDateString()).toBe(now.toDateString())
    expect(wrapper.find('.is-today').classes()).toContain('is-selected')
  })

  it('closes the month view with the back button and Esc', async () => {
    const wrapper = mount(DodecaCalendar, {
      props: {
        month: 5,
        'onUpdate:month': (month: number | null) => wrapper.setProps({ month }),
      },
    })
    await wrapper.vm.$nextTick()
    await findButton(wrapper, '返回').trigger('click')
    expect(wrapper.emitted('update:month')).toEqual([[null]])
    expect(wrapper.find('.rsh-dodeca-calendar__panel').exists()).toBe(false)

    await wrapper.setProps({ month: 6 })
    expect(title(wrapper)).toContain('6 月')
    await wrapper.find('.rsh-dodeca-calendar__panel').trigger('keydown', {
      key: 'Escape',
    })
    expect(wrapper.find('.rsh-dodeca-calendar__panel').exists()).toBe(false)
  })

  it('starts the week on firstDayOfWeek', async () => {
    const wrapper = mount(DodecaCalendar, {
      props: { year: 2027, month: 1, firstDayOfWeek: 7 },
    })
    await wrapper.vm.$nextTick()
    expect(
      wrapper.findAll('.rsh-dodeca-calendar__weekday').map((th) => th.text())
    ).toEqual(['日', '一', '二', '三', '四', '五', '六'])
  })

  it('renders the date-cell slot with the Element Calendar scope', async () => {
    const wrapper = mount(DodecaCalendar, {
      props: { modelValue: new Date(2027, 1, 14), month: 2 },
      slots: {
        'date-cell': `<template #date-cell="{ date, data }">
          <i :data-type="data.type" :data-selected="data.isSelected">{{ data.day }}|{{ date.getDate() }}</i>
        </template>`,
      },
    })
    await wrapper.vm.$nextTick()
    const marks = wrapper.findAll('i')
    // 2027 年 2 月正好 4 周，没有补位
    expect(marks).toHaveLength(28)
    expect(marks[0].text()).toBe('2027-02-01|1')
    expect(marks[0].attributes('data-type')).toBe('current-month')
    const selected = marks.filter(
      (m) => m.attributes('data-selected') === 'true'
    )
    expect(selected.map((m) => m.text())).toEqual(['2027-02-14|14'])
  })
})
