import type { AbstractAgent, Context } from '@ag-ui/client'
import type { AgentChatTool } from '@rsh-ui/hooks'

export interface ChatProps {
  /**
   * @description AG-UI agent 实例，如 `new HttpAgent({ url })`。
   * 用普通变量或 `shallowRef` 保存，不要放进 `ref` / `reactive`
   */
  agent?: AbstractAgent | null
  /** @description 前端工具：agent 调用后在浏览器中执行，结果发回 agent */
  tools?: AgentChatTool[]
  /** @description 随每次运行发给 agent 的上下文 */
  context?: Context[]
  /** @description 一次发送内最多自动执行几轮前端工具 */
  maxToolRounds?: number
  /** @description 输入框占位文字 */
  placeholder?: string
  /** @description 发送按钮文字 */
  sendText?: string
  /** @description 停止按钮文字 */
  stopText?: string
  /** @description 重试按钮文字 */
  retryText?: string
  /** @description 禁用输入 */
  disabled?: boolean
}

export const chatEmits = {
  /** 用户发送消息，参数是去掉首尾空白后的内容 */
  send: (content: string) => typeof content === 'string',
  /** 运行失败；中止不触发 */
  error: (error: Error) => error instanceof Error,
}
export type ChatEmits = typeof chatEmits

export type ChatToolCallStatus = 'pending' | 'done' | 'error'

export interface ChatToolCallItem {
  id: string
  name: string
  /** 参数 JSON 字符串，流式输出时可能不完整 */
  arguments: string
  /** 工具结果，还没有结果时为 undefined */
  result?: string
  /** 工具执行失败的原因 */
  error?: string
  status: ChatToolCallStatus
}

export interface ChatMessageItem {
  id: string
  role: 'user' | 'assistant'
  /** 文本内容；多模态消息只取文本部分 */
  content: string
  /** assistant 消息发起的工具调用，已合并对应的 tool 结果 */
  toolCalls: ChatToolCallItem[]
}
