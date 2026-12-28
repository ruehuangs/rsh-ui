import { HttpAgent } from '@ag-ui/client'

import type { RunAgentInput } from '@ag-ui/client'

type AgentEvent = Record<string, unknown> & { type: string }
type Script = (input: RunAgentInput, index: number) => AgentEvent[]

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

/** 用假 fetch 按脚本返回 SSE 事件流的真实 HttpAgent，记录每次运行的输入 */
export const createSseAgent = (script: Script, { delay = 0 } = {}) => {
  const inputs: RunAgentInput[] = []
  const fetch = async (_url: string, init: RequestInit) => {
    const input = JSON.parse(init.body as string) as RunAgentInput
    const events = script(input, inputs.length)
    inputs.push(input)
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for (const event of events) {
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
      headers: { 'content-type': 'text/event-stream' },
    })
  }
  return { agent: new HttpAgent({ url: 'mock://agent', fetch }), inputs }
}

/** 一次完整的运行：可选的文本回复 + 可选的工具调用 */
export const runEvents = (
  input: RunAgentInput,
  {
    text = [],
    toolCalls = [],
  }: {
    text?: string[]
    toolCalls?: { id: string; name: string; args: string }[]
  }
): AgentEvent[] => {
  const { threadId, runId } = input
  const messageId = `msg-${runId}`
  return [
    { type: 'RUN_STARTED', threadId, runId },
    ...(text.length
      ? [
          { type: 'TEXT_MESSAGE_START', messageId, role: 'assistant' },
          ...text.map((delta) => ({
            type: 'TEXT_MESSAGE_CONTENT',
            messageId,
            delta,
          })),
          { type: 'TEXT_MESSAGE_END', messageId },
        ]
      : []),
    ...toolCalls.flatMap(({ id, name, args }) => [
      {
        type: 'TOOL_CALL_START',
        toolCallId: id,
        toolCallName: name,
        parentMessageId: messageId,
      },
      { type: 'TOOL_CALL_ARGS', toolCallId: id, delta: args },
      { type: 'TOOL_CALL_END', toolCallId: id },
    ]),
    { type: 'RUN_FINISHED', threadId, runId },
  ]
}
