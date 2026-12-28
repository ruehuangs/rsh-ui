<template>
  <div :class="chatKls">
    <div
      ref="listRef"
      :class="ns.e('list')"
      role="log"
      aria-live="polite"
      :aria-busy="isRunning"
      @scroll="onScroll"
    >
      <div v-if="showEmpty" :class="ns.e('empty')">
        <slot name="empty" />
      </div>

      <div
        v-for="item in visibleItems"
        :key="item.id"
        :class="[
          ns.e('message'),
          ns.em('message', item.role),
          ns.is('streaming', item.id === streamingId),
        ]"
      >
        <div
          v-if="item.content || item.id === streamingId"
          :class="ns.e('bubble')"
        >
          <slot
            name="message"
            :item="item"
            :streaming="item.id === streamingId"
          >
            {{ item.content }}
          </slot>
        </div>
        <div
          v-for="call in item.toolCalls"
          :key="call.id"
          :class="[ns.e('tool'), ns.is(call.status)]"
          :aria-busy="call.status === 'pending'"
        >
          <slot name="tool-call" :tool-call="call">
            <div :class="ns.e('tool-name')">{{ call.name }}</div>
            <pre v-if="call.arguments" :class="ns.e('tool-args')">{{
              call.arguments
            }}</pre>
            <pre
              v-if="call.status !== 'pending'"
              :class="ns.e('tool-result')"
              >{{ call.error ?? call.result }}</pre>
          </slot>
        </div>
      </div>

      <div
        v-if="waiting"
        :class="[
          ns.e('message'),
          ns.em('message', 'assistant'),
          ns.is('streaming'),
        ]"
      >
        <div :class="ns.e('bubble')" />
      </div>

      <div v-if="error" :class="ns.e('error')" role="alert">
        <span :class="ns.e('error-text')">{{ error.message }}</span>
        <rsh-button size="small" @click="run">{{ retryText }}</rsh-button>
      </div>
    </div>

    <form :class="ns.e('footer')" @submit.prevent="submit">
      <textarea
        ref="inputRef"
        v-model="input"
        :class="ns.e('input')"
        rows="1"
        :placeholder="placeholder"
        :aria-label="placeholder"
        :disabled="inputDisabled"
        @keydown.enter="onEnter"
      />
      <rsh-button v-if="isRunning" @click="abort">{{ stopText }}</rsh-button>
      <rsh-button
        v-else
        type="primary"
        native-type="submit"
        :disabled="!canSend"
      >
        {{ sendText }}
      </rsh-button>
    </form>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import { RshButton } from '@rsh-ui/components/button'
import { useAgentChat, useNamespace } from '@rsh-ui/hooks'
import { chatEmits } from './chat'
import { buildChatItems } from './items'

import type { ChatProps } from './chat'

defineOptions({
  name: 'RshChat',
})

const props = withDefaults(defineProps<ChatProps>(), {
  agent: null,
  placeholder: '输入消息，Enter 发送，Shift + Enter 换行',
  sendText: '发送',
  stopText: '停止',
  retryText: '重试',
})
const emit = defineEmits(chatEmits)

const ns = useNamespace('chat')

const { messages, status, isRunning, error, send, run, abort, clear } =
  useAgentChat(() => props.agent, {
    tools: () => props.tools,
    context: () => props.context,
    maxToolRounds: () => props.maxToolRounds,
    onError: (err) => emit('error', err),
  })

const items = computed(() => buildChatItems(messages.value))

// 运行中最后一条 assistant 消息正在流式输出
const streamingId = computed(() => {
  if (!isRunning.value) return undefined
  const last = items.value[items.value.length - 1]
  return last?.role === 'assistant' ? last.id : undefined
})

// 空的 assistant 消息（还没输出内容也没有工具调用）不占位
const visibleItems = computed(() =>
  items.value.filter(
    (item) =>
      item.content || item.toolCalls.length || item.id === streamingId.value
  )
)

// 已发送，agent 还没开始输出
const waiting = computed(() => isRunning.value && !streamingId.value)

const showEmpty = computed(
  () => !visibleItems.value.length && !isRunning.value && !error.value
)

const chatKls = computed(() => [
  ns.b(),
  ns.is('running', isRunning.value),
  ns.is('disabled', props.disabled),
])

const input = ref('')
const inputRef = ref<HTMLTextAreaElement>()
const inputDisabled = computed(() => props.disabled || !props.agent)
const canSend = computed(() => !inputDisabled.value && !!input.value.trim())

// 用户停在底部时跟随新内容滚动；往上翻看历史时不打扰
const listRef = ref<HTMLElement>()
let stickToBottom = true
const onScroll = () => {
  const el = listRef.value
  if (!el) return
  stickToBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 32
}
watch(
  [items, waiting, error],
  () => {
    const el = listRef.value
    if (el && stickToBottom) el.scrollTop = el.scrollHeight
  },
  { flush: 'post' }
)

const submit = () => {
  const content = input.value.trim()
  if (!canSend.value || isRunning.value) return
  input.value = ''
  stickToBottom = true
  emit('send', content)
  send(content)
}

const onEnter = (event: KeyboardEvent) => {
  // 输入法组字时的回车用于上屏，不发送
  if (event.shiftKey || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  submit()
}

const focus = () => inputRef.value?.focus()

defineExpose({
  /** @description 会话消息（AG-UI Message） */
  messages,
  /** @description 运行状态 */
  status,
  /** @description 发送一条消息，不触发 send 事件 */
  send,
  /** @description 不追加消息，重新运行 agent */
  run,
  /** @description 中止当前运行 */
  abort,
  /** @description 清空消息，开始新会话 */
  clear,
  /** @description 聚焦输入框 */
  focus,
})
</script>
