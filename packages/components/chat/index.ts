import { withInstall } from '@rsh-ui/utils'
import Chat from './src/chat.vue'

import type { SFCWithInstall } from '@rsh-ui/utils'

export const RshChat: SFCWithInstall<typeof Chat> = withInstall(Chat)
export default RshChat

export * from './src/chat'
export type { ChatInstance } from './src/instance'
