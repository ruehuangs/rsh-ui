import type { PrismDateValue } from './clock'
import type { PrismFont } from './font'
import type { PrismFace, PrismWallProps } from './prism-wall'
import type { PrismTextAlign } from './text'

export interface PrismTextProps extends Omit<
  PrismWallProps,
  'pattern' | 'rows' | 'columns'
> {
  /**
   * @description 要显示的文字。字体里没有的字符会被去掉，小写字母按大写显示；
   * 超出墙面容量的部分截掉
   */
  text?: string
  /** @description 横向棱柱数量；不传时单行显示，按文字宽度撑开 */
  columns?: number
  /** @description 纵向棱柱数量；不传时按行数撑开 */
  rows?: number
  /** @description 每行的水平对齐方式 */
  align?: PrismTextAlign
  /** @description 笔画转到哪个面 */
  textFace?: PrismFace
  /** @description 底色转到哪个面 */
  backgroundFace?: PrismFace
  /** @description 点阵字体 */
  font?: PrismFont
}

export interface PrismClockProps extends Omit<PrismTextProps, 'text'> {
  /**
   * @description 显示格式：YYYY / YY 年，MM / M 月，DD / D 日，HH / H 时（24 小时），
   * hh / h 时（12 小时），mm / m 分，ss / s 秒，A 为 AM / PM，[...] 内原样输出
   */
  format?: string
  /** @description 固定显示的时间；不传时显示当前时间并随时间更新 */
  value?: PrismDateValue
}

/** PrismText 自己用的 props，其余全部透传给 PrismWall */
export const prismTextOwnProps = [
  'text',
  'rows',
  'columns',
  'align',
  'textFace',
  'backgroundFace',
  'font',
] as const

/** 去掉 props 里的若干字段，用于把其余 props 透传给内层组件 */
export const omitProps = <T extends object, K extends keyof T>(
  props: T,
  keys: readonly K[]
) => {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(props)) {
    if (!keys.includes(key as K)) out[key] = value
  }
  return out as Omit<T, K>
}
