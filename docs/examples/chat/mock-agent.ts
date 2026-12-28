// 不连接真实模型的 mock agent：HttpAgent + 假 fetch，按 AG-UI 协议返回 SSE 事件流。
// 走的是 HttpAgent 真实的 SSE 解析流程，换成真实后端时只需去掉 fetch：
//   new HttpAgent({ url: '/api/agent' })
import { HttpAgent } from '@ag-ui/client'

import type { Message, RunAgentInput } from '@ag-ui/client'

type AgentEvent = Record<string, unknown> & { type: string }

const encoder = new TextEncoder()

const sleep = (ms: number, signal?: AbortSignal | null) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true }
    )
  })

const textOf = (message: Message | undefined) => {
  if (!message || typeof message.content !== 'string') return ''
  return message.content
}

/** 一条文本消息：START、按两个字一段的 CONTENT、END */
const textMessage = (messageId: string, text: string): AgentEvent[] => [
  { type: 'TEXT_MESSAGE_START', messageId, role: 'assistant' },
  ...(text.match(/[\s\S]{1,2}/g) ?? []).map((delta) => ({
    type: 'TEXT_MESSAGE_CONTENT',
    messageId,
    delta,
  })),
  { type: 'TEXT_MESSAGE_END', messageId },
]

/** 根据最后一条消息决定这次运行返回哪些事件 */
const respond = ({
  threadId,
  runId,
  messages,
  tools = [],
}: RunAgentInput): AgentEvent[] => {
  const started = { type: 'RUN_STARTED', threadId, runId }
  const finished = { type: 'RUN_FINISHED', threadId, runId }
  const last = messages[messages.length - 1]
  const messageId = `${runId}-text`

  // 上一轮调用了前端工具，这一轮根据工具结果回复
  if (last?.role === 'tool') {
    const reply = last.error
      ? `工具执行失败：${last.error}`
      : `工具返回了「${textOf(last)}」。`
    return [started, ...textMessage(messageId, reply), finished]
  }

  const content = textOf(last)

  if (content.includes('出错')) {
    return [
      started,
      { type: 'RUN_ERROR', message: '模拟的错误：agent 运行失败' },
    ]
  }

  // 页面注册了 get_time 工具时，问时间会让前端去执行
  if (/时间|几点/.test(content) && tools.some((t) => t.name === 'get_time')) {
    return [
      started,
      ...textMessage(messageId, '我来查一下当前时间。'),
      {
        type: 'TOOL_CALL_START',
        toolCallId: `${runId}-tool`,
        toolCallName: 'get_time',
        parentMessageId: messageId,
      },
      {
        type: 'TOOL_CALL_ARGS',
        toolCallId: `${runId}-tool`,
        delta: JSON.stringify({ timeZone: 'Asia/Shanghai' }),
      },
      { type: 'TOOL_CALL_END', toolCallId: `${runId}-tool` },
      finished,
    ]
  }

  const reply =
    `收到：「${content}」。\n` +
    '这是 mock agent 逐字流式返回的回复，没有连接真实模型。' +
    '试试发送「现在几点」或「出错」。'
  return [started, ...textMessage(messageId, reply), finished]
}

/** delay：相邻两个事件的间隔（ms） */
export const createMockAgent = ({ delay = 40 } = {}) =>
  new HttpAgent({
    url: 'mock://agent',
    fetch: async (_url, init) => {
      const input = JSON.parse(init.body as string) as RunAgentInput
      const body = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            await sleep(delay * 5, init.signal)
            for (const event of respond(input)) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
              )
              await sleep(delay, init.signal)
            }
            controller.close()
          } catch (err) {
            // 与真实 fetch 一致：中止时 body 以 AbortError 结束
            controller.error(err)
          }
        },
      })
      return new Response(body, {
        headers: { 'Content-Type': 'text/event-stream' },
      })
    },
  })
