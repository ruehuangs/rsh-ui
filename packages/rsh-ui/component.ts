import { RshButton, RshButtonGroup } from '@rsh-ui/components/button'
import { RshChat } from '@rsh-ui/components/chat'
import { RshDodecaCalendar } from '@rsh-ui/components/dodeca-calendar'
import {
  RshPrismDate,
  RshPrismText,
  RshPrismTime,
  RshPrismWall,
} from '@rsh-ui/components/prism-wall'

import type { Plugin } from 'vue'

export default [
  RshButton,
  RshButtonGroup,
  RshPrismWall,
  RshPrismText,
  RshPrismDate,
  RshPrismTime,
  RshDodecaCalendar,
  RshChat,
] as Plugin[]
