<script setup lang="ts">
// 默认用 mock agent；地址栏加 ?agent=<url> 连接真实的 AG-UI 后端
import { HttpAgent } from '@ag-ui/client'
import { RshChat } from 'rsh-ui'
import { createMockAgent } from '../docs/examples/chat/mock-agent'

import type { AgentChatTool } from 'rsh-ui'

const url = new URLSearchParams(location.search).get('agent')
const agent = url ? new HttpAgent({ url }) : createMockAgent()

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

<template>
  <div class="chat-play rsh-style-line-art">
    <RshChat :agent="agent" :tools="tools">
      <template #empty>
        {{ url ? `已连接 ${url}` : 'mock agent：试试「现在几点」或「出错」' }}
      </template>
    </RshChat>
  </div>
</template>

<style scoped>
.chat-play {
  box-sizing: border-box;
  height: 100vh;
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
</style>
