import { describe, expect, it } from 'vitest'
import {
  formatDay,
  getMonthCells,
  getMonthWeeks,
  getWeekdayNames,
  isSameDay,
  toDate,
} from '../src/calendar'

const days = (weeks: number[][]) => weeks.flat().filter(Boolean)

describe('getMonthWeeks', () => {
  it('starts the week on Monday by default', () => {
    // 2027-01-01 是周五
    expect(getMonthWeeks(2027, 0)[0]).toEqual([0, 0, 0, 0, 1, 2, 3])
    // 2027-02-01 是周一，2 月正好 4 行
    const feb = getMonthWeeks(2027, 1)
    expect(feb[0]).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(feb).toHaveLength(4)
  })

  it('follows firstDayOfWeek', () => {
    // 周日开头：2027-01-01（周五）在第 6 列
    expect(getMonthWeeks(2027, 0, 7)[0]).toEqual([0, 0, 0, 0, 0, 1, 2])
    // 周五开头：1 号在第 1 列
    expect(getMonthWeeks(2027, 0, 5)[0][0]).toBe(1)
    // 超出 1 ~ 7 按周一处理
    expect(getMonthWeeks(2027, 0, 0)).toEqual(getMonthWeeks(2027, 0))
  })

  it('lists every day of the month once', () => {
    for (let month = 0; month < 12; month++) {
      const total = new Date(2027, month + 1, 0).getDate()
      expect(days(getMonthWeeks(2027, month))).toEqual(
        Array.from({ length: total }, (_, i) => i + 1)
      )
    }
  })

  it('handles leap years and six-week months', () => {
    expect(days(getMonthWeeks(2028, 1))).toHaveLength(29)
    // 2027-05-01 是周六，31 天跨 6 行
    expect(getMonthWeeks(2027, 4)).toHaveLength(6)
  })

  it('does not map years 0 ~ 99 to the 1900s', () => {
    // 公元 1 年 1 月 1 日是周一（前推格里历）
    expect(getMonthWeeks(1, 0)[0][0]).toBe(1)
  })
})

describe('getMonthCells', () => {
  it('fills the first and last week with the neighbouring months', () => {
    const weeks = getMonthCells(2027, 0)
    expect(weeks[0].slice(0, 4).map((c) => [c.type, c.day])).toEqual([
      ['prev-month', '2026-12-28'],
      ['prev-month', '2026-12-29'],
      ['prev-month', '2026-12-30'],
      ['prev-month', '2026-12-31'],
    ])
    expect(weeks[0][4]).toMatchObject({
      type: 'current-month',
      day: '2027-01-01',
    })
    // 2027-01-31 是周日，最后一行不用补
    expect(weeks.at(-1)!.at(-1)).toMatchObject({
      type: 'current-month',
      day: '2027-01-31',
    })
    // 2027-03-31 是周三，补到 4 月 4 日
    expect(getMonthCells(2027, 2).at(-1)!.slice(3)).toMatchObject([
      { type: 'next-month', day: '2027-04-01' },
      { type: 'next-month', day: '2027-04-02' },
      { type: 'next-month', day: '2027-04-03' },
      { type: 'next-month', day: '2027-04-04' },
    ])
  })
})

describe('getWeekdayNames', () => {
  it('rotates to the first day of the week', () => {
    expect(getWeekdayNames()).toEqual([
      '一',
      '二',
      '三',
      '四',
      '五',
      '六',
      '日',
    ])
    expect(getWeekdayNames(7)).toEqual([
      '日',
      '一',
      '二',
      '三',
      '四',
      '五',
      '六',
    ])
  })
})

describe('toDate', () => {
  it('parses yyyy-MM-dd as a local date', () => {
    const date = toDate('2027-03-04')!
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([
      2027, 2, 4,
    ])
    expect(date.getHours()).toBe(0)
    expect(formatDay(toDate('2027/3/4')!)).toBe('2027-03-04')
  })

  it('accepts Date and timestamps, and rejects invalid values', () => {
    const now = new Date(2027, 5, 1, 12)
    expect(toDate(now)).not.toBe(now)
    expect(isSameDay(toDate(now), now)).toBe(true)
    expect(isSameDay(toDate(now.getTime()), now)).toBe(true)
    expect(toDate('not a date')).toBeUndefined()
    expect(toDate('')).toBeUndefined()
    expect(toDate(undefined)).toBeUndefined()
  })
})
