<script setup>
import Basic from '../examples/chat/basic.vue'
import Tools from '../examples/chat/tools.vue'
import Slots from '../examples/chat/slots.vue'
</script>

# Chat 对话

与 AI agent 对话的组件，基于 [AG-UI 协议](https://docs.ag-ui.com/introduction)：前端把会话以 `RunAgentInput` 发给 agent，agent 用 SSE 流式返回事件（文本、工具调用、状态）。组件负责消息列表、流式输出、停止、重试和前端工具；后端可以是任何兼容 AG-UI 的 agent（LangGraph、Mastra、Google ADK、Spring AI 等框架都有适配，也可以自己写一个 SSE 接口）。

模型的 API Key 放在后端，不要放进前端。

## 安装

`@ag-ui/client` 是可选的 peer 依赖，只有用到 Chat 时才需要安装。它又以 `zod` 为 peer 依赖，包管理器没有自动安装时一并装上：

```bash
pnpm add @ag-ui/client zod
```

rsh-ui 只在类型层面引用 `@ag-ui/client`，不使用 Chat 时不需要安装，全量包也不包含它。

## 基础用法

`agent` 传入 AG-UI agent 实例。Enter 发送，Shift + Enter 换行，输入法组字时的 Enter 不会发送。回复过程中可以点「停止」，已经收到的内容会保留。

本页示例都用 mock agent（[`mock-agent.ts`](#mock-agent)），不连接真实模型。

<div class="demo"><Basic /></div>

<<< ../examples/chat/basic.vue

## 连接后端

真实后端用 `HttpAgent`，组件不需要改：

```ts
import { HttpAgent } from '@ag-ui/client'

const agent = new HttpAgent({
  url: '/api/agent',
  headers: { Authorization: `Bearer ${token}` },
})
```

agent 实例用普通变量、`shallowRef` 或 `markRaw` 保存，不要放进 `ref` / `reactive`：深层响应式代理会包住 agent 内部的 rxjs 对象。

同一个 agent 实例保存一段会话（`threadId` 和消息）。换一个实例就是切换会话，组件会显示新实例里已有的消息。

## 前端工具

`tools` 注册在浏览器中执行的工具，随每次运行发给 agent。agent 调用这些工具时，组件在这次运行结束后执行 `handler`，把返回值作为 `tool` 消息追加到会话，再自动运行一次 agent，让它根据结果继续回复。

- `handler` 的参数是解析后的 JSON 对象，可以返回 Promise。返回字符串原样作为结果，其他值用 `JSON.stringify` 序列化。
- `handler` 抛错时，结果消息带 `error`，agent 会收到失败原因。
- 一次发送内最多自动执行 `max-tool-rounds` 轮（默认 5），超过后停止并报错。
- 不在 `tools` 里的工具调用交给 agent 自己处理（后端工具），组件只展示。

<div class="demo"><Tools /></div>

<<< ../examples/chat/tools.vue

## 自定义渲染

- `message` 插槽：自定义消息内容，参数 `item` 是 [`ChatMessageItem`](#类型)，`streaming` 表示这条消息正在流式输出。
- `tool-call` 插槽：自定义工具调用卡片，参数 `toolCall` 是 [`ChatToolCallItem`](#类型)。
- `empty` 插槽：没有消息时显示，可以放推荐问题，配合实例方法 `send` 发送。

组件默认把消息按纯文本显示（保留换行），不解析 Markdown。需要 Markdown 时在 `message` 插槽里自己渲染，例如 `markdown-it` 的输出先经过 `DOMPurify` 过滤，再用 `v-html` 插入。agent 的输出不可信，不要把未过滤的 HTML 直接插入页面。

<div class="demo"><Slots /></div>

<<< ../examples/chat/slots.vue

## 错误与重试

请求失败或 agent 返回 `RUN_ERROR` 时，列表末尾显示错误原因和「重试」按钮，同时触发 `error` 事件。重试不会追加消息，用当前会话重新运行 agent。点「停止」不算失败。

## 不用组件：useAgentChat

需要完全自定义界面时，直接用组件内部的 hook。它把 agent 的事件流转成响应式状态，处理前端工具、中止和重试：

```ts
import { useAgentChat } from 'rsh-ui'
import { HttpAgent } from '@ag-ui/client'

const agent = new HttpAgent({ url: '/api/agent' })
const { messages, status, error, send, abort, run, clear } = useAgentChat(
  agent,
  { tools, context, maxToolRounds: 5, onError: console.error }
)
```

`messages` 是 AG-UI 的原始 `Message[]`（包括 system、tool 等角色），流式输出时逐段更新；`status` 为 `'idle' | 'running' | 'error'`。`agent`、`tools`、`context` 都可以传 ref 或 getter。

## mock agent

示例用的 mock agent：`HttpAgent` 加一个假的 `fetch`，按 AG-UI 协议返回 SSE 事件流，走的是 `HttpAgent` 真实的解析流程。可以用来离线开发和写测试。

<<< ../examples/chat/mock-agent.ts

## API

### Attributes

| 属性            | 说明                               | 类型                                       | 默认值                                       |
| --------------- | ---------------------------------- | ------------------------------------------ | -------------------------------------------- |
| agent           | AG-UI agent 实例，为空时禁用输入   | `AbstractAgent \| null`                    | `null`                                       |
| tools           | 前端工具                           | [`AgentChatTool[]`](#类型)                 | —                                            |
| context         | 随每次运行发给 agent 的上下文      | `{ description: string, value: string }[]` | —                                            |
| max-tool-rounds | 一次发送内最多自动执行几轮前端工具 | `number`                                   | `5`                                          |
| placeholder     | 输入框占位文字                     | `string`                                   | `'输入消息，Enter 发送，Shift + Enter 换行'` |
| send-text       | 发送按钮文字                       | `string`                                   | `'发送'`                                     |
| stop-text       | 停止按钮文字                       | `string`                                   | `'停止'`                                     |
| retry-text      | 重试按钮文字                       | `string`                                   | `'重试'`                                     |
| disabled        | 禁用输入                           | `boolean`                                  | `false`                                      |

组件高度为 `100%`，由外层容器决定；消息超出时列表内滚动，停在底部时跟随新内容。

### Events

| 事件名 | 说明                                                        | 类型                        |
| ------ | ----------------------------------------------------------- | --------------------------- |
| send   | 用户发送消息，参数是去掉首尾空白后的内容                    | `(content: string) => void` |
| error  | 运行失败（请求出错、`RUN_ERROR`、工具轮次超限），停止不触发 | `(error: Error) => void`    |

### Slots

| 插槽名    | 说明             | 参数                                            |
| --------- | ---------------- | ----------------------------------------------- |
| message   | 消息内容         | `{ item: ChatMessageItem, streaming: boolean }` |
| tool-call | 工具调用卡片     | `{ toolCall: ChatToolCallItem }`                |
| empty     | 没有消息时的内容 | —                                               |

### Exposes

| 名称     | 说明                             | 类型                                                   |
| -------- | -------------------------------- | ------------------------------------------------------ |
| messages | 会话消息（AG-UI `Message[]`）    | `Readonly<ShallowRef<readonly Message[]>>`             |
| status   | 运行状态                         | `Readonly<ShallowRef<'idle' \| 'running' \| 'error'>>` |
| send     | 发送一条消息，不触发 `send` 事件 | `(content: string) => Promise<void>`                   |
| run      | 不追加消息，重新运行 agent       | `() => Promise<void>`                                  |
| abort    | 中止当前运行                     | `() => void`                                           |
| clear    | 清空消息并换新的 `threadId`      | `() => void`                                           |
| focus    | 聚焦输入框                       | `() => void`                                           |

### 类型

```ts
interface AgentChatTool<TArgs = Record<string, any>> {
  name: string
  description: string
  /** 参数的 JSON Schema，缺省为无参数的 object */
  parameters?: Record<string, unknown>
  handler(args: TArgs): unknown
}

interface ChatMessageItem {
  id: string
  role: 'user' | 'assistant'
  /** 文本内容；多模态消息只取文本部分 */
  content: string
  toolCalls: ChatToolCallItem[]
}

interface ChatToolCallItem {
  id: string
  name: string
  /** 参数 JSON 字符串，流式输出时可能不完整 */
  arguments: string
  result?: string
  error?: string
  status: 'pending' | 'done' | 'error'
}
```
