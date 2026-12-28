<template>
  <div class="chat-demo">
    <rsh-chat ref="chatRef" :agent="agent" :tools="tools">
      <template #empty>
        <div class="suggestions">
          <rsh-button
            v-for="text in suggestions"
            :key="text"
            size="small"
            @click="chatRef?.send(text)"
          >
            {{ text }}
          </rsh-button>
        </div>
      </template>
      <template #message="{ item, streaming }">
        <span v-if="item.role === 'assistant'" class="label">
          {{ streaming ? '正在回复' : 'Agent' }}
        </span>
        <span>{{ item.content }}</span>
      </template>
      <template #tool-call="{ toolCall }">
        调用 <code>{{ toolCall.name }}</code>
        <template v-if="toolCall.status === 'pending'">中…</template>
        <template v-else
          >，结果：{{ toolCall.error ?? toolCall.result }}</template
        >
      </template>
    </rsh-chat>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { createMockAgent } from './mock-agent'

import type { AgentChatTool, ChatInstance } from 'rsh-ui'

const agent = createMockAgent()
const chatRef = ref<ChatInstance>()
const suggestions = ['你好', '现在几点', '出错']

const tools: AgentChatTool[] = [
  {
    name: 'get_time',
    description: '获取当前时间',
    handler: () => new Date().toLocaleTimeString('zh-CN'),
  },
]
</script>

<style scoped>
.chat-demo {
  height: 420px;
}

.suggestions {
  display: flex;
  gap: 8px;
}

.label {
  display: block;
  font-size: 12px;
  color: var(--rsh-text-color-secondary);
}
</style>
