import { withInstall, withNoopInstall } from '@rsh-ui/utils'
import PrismWall from './src/prism-wall.vue'
import PrismText from './src/prism-text.vue'
import PrismDate from './src/prism-date.vue'
import PrismTime from './src/prism-time.vue'

import type { SFCWithInstall } from '@rsh-ui/utils'

export const RshPrismWall: SFCWithInstall<typeof PrismWall> & {
  PrismText: typeof PrismText
  PrismDate: typeof PrismDate
  PrismTime: typeof PrismTime
} = withInstall(PrismWall, { PrismText, PrismDate, PrismTime })
export const RshPrismText: SFCWithInstall<typeof PrismText> =
  withNoopInstall(PrismText)
export const RshPrismDate: SFCWithInstall<typeof PrismDate> =
  withNoopInstall(PrismDate)
export const RshPrismTime: SFCWithInstall<typeof PrismTime> =
  withNoopInstall(PrismTime)
export default RshPrismWall

export * from './src/prism-wall'
export type { PrismClockProps, PrismTextProps } from './src/prism-text'
export { prismFont3x5 } from './src/font'
export type { PrismFont } from './src/font'
export { formatPrismDate } from './src/clock'
export type { PrismDateValue } from './src/clock'
export { getPrismTextCapacity, sanitizePrismText } from './src/text'
export type { PrismTextAlign } from './src/text'
export type { PrismWallInstance } from './src/instance'
