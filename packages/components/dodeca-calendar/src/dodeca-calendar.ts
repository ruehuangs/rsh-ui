import { UPDATE_MODEL_EVENT } from '@rsh-ui/constants'

import type { DodecaCellType, DodecaDateValue } from './calendar'

export interface DodecaCalendarProps {
  /** @description 选中的日期，支持 v-model */
  modelValue?: DodecaDateValue
  /** @description 年份，支持 v-model:year。默认取选中日期的年份，没有选中时为今年 */
  year?: number
  /**
   * @description 推近显示的月份 1 ~ 12，支持 v-model:month。
   * null 为显示十二面体（或展开图）全貌
   */
  month?: number | null
  /** @description 周起始日，1 ~ 7 对应周一 ~ 周日 */
  firstDayOfWeek?: number
  /** @description 全貌是否折成十二面体，false 时平铺成展开图 */
  folded?: boolean
  /** @description 折叠 / 展开、推近 / 拉远的动画时长（ms），0 为不播放动画 */
  duration?: number
  /** @description 折好后是否可以拖拽旋转 */
  draggable?: boolean
}

const isMonth = (month: number | null) =>
  month === null || (Number.isInteger(month) && month >= 1 && month <= 12)

export const dodecaCalendarEmits = {
  [UPDATE_MODEL_EVENT]: (date: Date) => date instanceof Date,
  'update:year': (year: number) => Number.isInteger(year),
  'update:month': isMonth,
  /** 折叠 / 展开、推近 / 拉远的动画结束 */
  finish: () => true,
}
export type DodecaCalendarEmits = typeof dodecaCalendarEmits

/** date-cell 插槽的参数，与 Element 的 Calendar 一致 */
export interface DodecaDateCellScope {
  /** 单元格代表的日期 */
  date: Date
  data: {
    /** 日期所属月份 */
    type: DodecaCellType
    /** 是否选中 */
    isSelected: boolean
    /** yyyy-MM-dd */
    day: string
  }
}

/** 月份：1 ~ 12 的整数原样返回，其他值为 null */
export const normalizeMonth = (month: number | null | undefined) =>
  month != null && isMonth(month) ? month : null
