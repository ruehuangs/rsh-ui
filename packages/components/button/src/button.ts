import type { Component } from 'vue'
import type { ComponentSize } from '@rsh-ui/constants'

export const buttonTypes = [
  'default',
  'primary',
  'success',
  'warning',
  'info',
  'danger',
  '',
] as const
export const buttonNativeTypes = ['button', 'submit', 'reset'] as const

export type ButtonType = (typeof buttonTypes)[number]
export type ButtonNativeType = (typeof buttonNativeTypes)[number]

export interface ButtonProps {
  /** @description 尺寸 */
  size?: ComponentSize
  /** @description 禁用 */
  disabled?: boolean
  /** @description 类型 */
  type?: ButtonType
  /** @description 原生 type */
  nativeType?: ButtonNativeType
  /** @description 加载中 */
  loading?: boolean
  /** @description 朴素按钮 */
  plain?: boolean
  /** @description 圆角按钮 */
  round?: boolean
  /** @description 圆形按钮 */
  circle?: boolean
  /** @description 自定义元素标签 */
  tag?: string | Component
}

export const buttonEmits = {
  click: (evt: MouseEvent) => evt instanceof MouseEvent,
}
export type ButtonEmits = typeof buttonEmits
