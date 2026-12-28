<template>
  <div class="chat-demo">
    <rsh-chat :agent="agent" :tools="tools">
      <template #empty>问一句「现在几点」</template>
    </rsh-chat>
  </div>
</template>

<script setup lang="ts">
import { createMockAgent } from './mock-agent'

import type { AgentChatTool } from 'rsh-ui'

const agent = createMockAgent()

const tools: AgentChatTool[] = [
  {
    name: 'get_time',
    description: '获取指定时区的当前时间',
    parameters: {
      type: 'object',
      properties: { timeZone: { type: 'string', description: 'IANA 时区' } },
    },
    handler: ({ timeZone }: { timeZone?: string }) =>
      new Date().toLocaleTimeString('zh-CN', { timeZone }),
  },
]
</script>

<style scoped>
.chat-demo {
  height: 420px;
}
</style>
