import { RshButton, RshButtonGroup } from '@rsh-ui/components/button'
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
] as Plugin[]
