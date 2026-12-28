<template>
  <div class="chat-demo">
    <rsh-chat :agent="agent">
      <template #empty>向 mock agent 发一条消息</template>
    </rsh-chat>
  </div>
</template>

<script setup lang="ts">
import { createMockAgent } from './mock-agent'

// 普通变量即可，不要放进 ref / reactive
const agent = createMockAgent()
</script>

<style scoped>
.chat-demo {
  height: 420px;
}
</style>
