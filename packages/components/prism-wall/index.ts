import { withInstall } from '@rsh-ui/utils'
import PrismWall from './src/prism-wall.vue'

import type { SFCWithInstall } from '@rsh-ui/utils'

export const RshPrismWall: SFCWithInstall<typeof PrismWall> =
  withInstall(PrismWall)
export default RshPrismWall

export * from './src/prism-wall'
export type { PrismWallInstance } from './src/instance'
