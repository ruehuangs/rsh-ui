import type { Message, ToolCall } from '@ag-ui/client'

/** crypto.randomUUID 只在安全上下文（HTTPS / localhost）可用，否则回退 */
export const generateId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export const toError = (err: unknown): Error =>
  err instanceof Error ? err : new Error(String(err))

/** 工具返回值序列化为 ToolMessage.content */
export const stringifyToolResult = (result: unknown): string => {
  if (result === undefined) return ''
  if (typeof result === 'string') return result
  return JSON.stringify(result)
}

/** 解析工具参数，空串视为无参数 */
export const parseToolArgs = (raw: string): Record<string, unknown> => {
  if (!raw.trim()) return {}
  const args: unknown = JSON.parse(raw)
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    throw new TypeError('工具参数不是 JSON 对象')
  }
  return args as Record<string, unknown>
}

/**
 * 找出本轮留给前端执行的工具调用：id 在 pendingIds 中、name 有对应 handler、
 * 且还没有 role 为 tool 的结果消息。按 pendingIds 的顺序返回。
 */
export const findPendingToolCalls = (
  messages: readonly Message[],
  pendingIds: readonly string[],
  toolNames: ReadonlySet<string>
): ToolCall[] => {
  if (!pendingIds.length || !toolNames.size) return []

  const calls = new Map<string, ToolCall>()
  const answered = new Set<string>()
  for (const message of messages) {
    if (message.role === 'assistant') {
      for (const call of message.toolCalls ?? []) calls.set(call.id, call)
    } else if (message.role === 'tool') {
      answered.add(message.toolCallId)
    }
  }

  return pendingIds
    .map((id) => calls.get(id))
    .filter(
      (call): call is ToolCall =>
        !!call && !answered.has(call.id) && toolNames.has(call.function.name)
    )
}
