import type { Message, ToolMessage, UserMessage } from '@ag-ui/client'
import type { ChatMessageItem } from './chat'

type Content = UserMessage['content'] | undefined

/** 取出文本内容，多模态消息只拼接 text 部分 */
export const contentText = (content: Content): string => {
  if (!content) return ''
  if (typeof content === 'string') return content
  return content.map((part) => (part.type === 'text' ? part.text : '')).join('')
}

/**
 * AG-UI 消息转成展示用的列表：只保留 user / assistant，
 * tool 结果合并到发起调用的 assistant 消息里，system、developer、reasoning、activity 不显示
 */
export const buildChatItems = (
  messages: readonly Message[]
): ChatMessageItem[] => {
  const results = new Map<string, ToolMessage>()
  for (const message of messages) {
    if (message.role === 'tool') results.set(message.toolCallId, message)
  }

  const items: ChatMessageItem[] = []
  for (const message of messages) {
    if (message.role === 'user') {
      items.push({
        id: message.id,
        role: 'user',
        content: contentText(message.content),
        toolCalls: [],
      })
    } else if (message.role === 'assistant') {
      items.push({
        id: message.id,
        role: 'assistant',
        content: message.content ?? '',
        toolCalls: (message.toolCalls ?? []).map((call) => {
          const result = results.get(call.id)
          return {
            id: call.id,
            name: call.function.name,
            arguments: call.function.arguments,
            result: result && contentText(result.content),
            error: result?.error,
            status: !result ? 'pending' : result.error ? 'error' : 'done',
          }
        }),
      })
    }
  }
  return items
}
