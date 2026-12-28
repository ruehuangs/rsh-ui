/** 月份名，下标 0 为一月 */
export const DODECA_MONTH_NAMES = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
] as const

/** 星期名，下标 0 为周日，与 Date#getDay() 一致 */
const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'] as const

/** 可作为日期传入的值：Date、时间戳（ms）或日期字符串 */
export type DodecaDateValue = Date | number | string

/** 日期所属月份，与 Element 的 Calendar 一致 */
export type DodecaCellType = 'prev-month' | 'current-month' | 'next-month'

export interface DodecaCell {
  date: Date
  /** yyyy-MM-dd */
  day: string
  type: DodecaCellType
}

/** 本地时间的某一天。用 setFullYear，0 ~ 99 年不会被当成 1900 ~ 1999 年 */
export const localDate = (year: number, month: number, day: number) => {
  const date = new Date(2000, 0, 1)
  date.setFullYear(year, month, day)
  return date
}

/** 周起始日：1 ~ 7 对应周一 ~ 周日，其他值按 1 处理 */
export const normalizeFirstDayOfWeek = (value: number | undefined) =>
  Number.isInteger(value) && value! >= 1 && value! <= 7 ? value! : 1

/**
 * 解析日期。`yyyy-MM-dd`（或 `/` 分隔）按本地时间解析：
 * `new Date('2027-03-04')` 会当成 UTC，在西半球时区会变成前一天
 */
export function toDate(value: DodecaDateValue | undefined | null) {
  if (value === undefined || value === null || value === '') return
  if (typeof value === 'string') {
    const m = /^(\d{1,4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value.trim())
    if (m) return localDate(+m[1], +m[2] - 1, +m[3])
  }
  const date = new Date(value instanceof Date ? value.getTime() : value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

export const isSameDay = (a: Date | undefined, b: Date | undefined) =>
  !!a &&
  !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

const pad = (n: number, width: number) => String(n).padStart(width, '0')

/** yyyy-MM-dd */
export const formatDay = (date: Date) =>
  `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`

/** 星期表头，从周起始日开始 */
export function getWeekdayNames(firstDayOfWeek = 1) {
  const first = normalizeFirstDayOfWeek(firstDayOfWeek) % 7
  return Array.from({ length: 7 }, (_, i) => WEEKDAY_NAMES[(first + i) % 7])
}

/**
 * 某月的日期表：每行一周，首尾不满一周的部分用上月 / 下月的日期补齐
 * @param month 0 ~ 11
 * @param firstDayOfWeek 1 ~ 7，周一 ~ 周日
 */
export function getMonthCells(
  year: number,
  month: number,
  firstDayOfWeek = 1
): DodecaCell[][] {
  const days = localDate(year, month + 1, 0).getDate()
  const first = normalizeFirstDayOfWeek(firstDayOfWeek) % 7
  const offset = (localDate(year, month, 1).getDay() - first + 7) % 7
  const weeks: DodecaCell[][] = []
  for (let start = 0; start < offset + days; start += 7) {
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const n = start + i - offset + 1
        const date = localDate(year, month, n)
        const type: DodecaCellType =
          n < 1 ? 'prev-month' : n > days ? 'next-month' : 'current-month'
        return { date, day: formatDay(date), type }
      })
    )
  }
  return weeks
}

/**
 * 某月的日期表，不属于本月的格子为 0
 * @param month 0 ~ 11
 * @param firstDayOfWeek 1 ~ 7，周一 ~ 周日
 */
export const getMonthWeeks = (
  year: number,
  month: number,
  firstDayOfWeek = 1
): number[][] =>
  getMonthCells(year, month, firstDayOfWeek).map((week) =>
    week.map((cell) =>
      cell.type === 'current-month' ? cell.date.getDate() : 0
    )
  )
