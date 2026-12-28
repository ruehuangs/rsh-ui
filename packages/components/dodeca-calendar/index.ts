import { withInstall } from '@rsh-ui/utils'
import DodecaCalendar from './src/dodeca-calendar.vue'

import type { SFCWithInstall } from '@rsh-ui/utils'

export const RshDodecaCalendar: SFCWithInstall<typeof DodecaCalendar> =
  withInstall(DodecaCalendar)
export default RshDodecaCalendar

export * from './src/dodeca-calendar'
export type { DodecaCalendarInstance } from './src/instance'
export type { DodecaCellType, DodecaDateValue } from './src/calendar'
