import { computed, shallowRef, toRaw, toValue, watch } from 'vue'
import { tryOnScopeDispose } from '@vueuse/core'
import {
  findPendingToolCalls,
  generateId,
  parseToolArgs,
  stringifyToolResult,
  toError,
} from './utils'

import type {
  AbstractAgent,
  Context,
  Message,
  State,
  Tool,
  ToolCall,
} from '@ag-ui/client'
import type { ComputedRef, MaybeRefOrGetter, ShallowRef } from 'vue'

export type AgentChatStatus = 'idle' | 'running' | 'error'

/** 前端工具：agent 发起调用后在浏览器中执行，结果作为 tool 消息发回 agent */
export interface AgentChatTool<
  TArgs extends Record<string, any> = Record<string, any>,
> {
  /** 工具名，与 agent 发起调用时的 toolCallName 对应 */
  name: string
  /** 告诉模型这个工具做什么 */
  description: string
  /** 参数的 JSON Schema，缺省为无参数的 object */
  parameters?: Record<string, unknown>
  /** 返回值序列化后作为结果（字符串原样，其余 JSON.stringify）；抛错时结果带 error */
  handler(args: TArgs): unknown
}

export interface UseAgentChatOptions {
  /** 前端工具，随每次运行发给 agent */
  tools?: MaybeRefOrGetter<readonly AgentChatTool[] | undefined>
  /** 随每次运行发给 agent 的上下文 */
  context?: MaybeRefOrGetter<readonly Context[] | undefined>
  /** 一次发送内最多自动执行几轮前端工具，默认 5 */
  maxToolRounds?: MaybeRefOrGetter<number | undefined>
  /** 运行失败时调用：请求出错、agent 返回 RUN_ERROR、工具轮次超限。中止不算失败 */
  onError?: (error: Error) => void
}

export interface UseAgentChatReturn {
  /** 会话消息，流式输出时逐段更新 */
  messages: Readonly<ShallowRef<readonly Message[]>>
  /** agent 的共享状态（STATE_SNAPSHOT / STATE_DELTA） */
  state: Readonly<ShallowRef<State>>
  status: Readonly<ShallowRef<AgentChatStatus>>
  isRunning: ComputedRef<boolean>
  /** 最近一次失败的原因，下次运行开始时清空 */
  error: Readonly<ShallowRef<Error | undefined>>
  /** 追加一条用户消息并运行 agent；运行中或内容为空时忽略 */
  send: (content: string) => Promise<void>
  /** 不追加消息，直接运行 agent，用于失败后重试 */
  run: () => Promise<void>
  /** 中止当前运行，已收到的内容保留 */
  abort: () => void
  /** 清空消息并换新的 threadId，开始新会话 */
  clear: () => void
}

const DEFAULT_MAX_TOOL_ROUNDS = 5
const EMPTY_PARAMETERS = { type: 'object', properties: {} }

/**
 * 把 AG-UI agent 的事件流转成响应式会话状态。
 * 只用到 agent 实例的方法，不在运行时 import @ag-ui/client（可选 peer 依赖）。
 *
 * const agent = new HttpAgent({ url: '/api/agent' })
 * const { messages, send, abort } = useAgentChat(agent)
 */
export const useAgentChat = (
  agent: MaybeRefOrGetter<AbstractAgent | null | undefined>,
  options: UseAgentChatOptions = {}
): UseAgentChatReturn => {
  const messages = shallowRef<readonly Message[]>([])
  const state = shallowRef<State>()
  const status = shallowRef<AgentChatStatus>('idle')
  const error = shallowRef<Error>()
  const isRunning = computed(() => status.value === 'running')

  // agent 可能经过 reactive / props 代理，内部的 rxjs 对象不能被代理
  const current = (): AbstractAgent | undefined =>
    toRaw(toValue(agent)) ?? undefined

  // 每次运行、切换 agent、清空时自增，过期的运行不再改状态
  let token = 0
  let aborted = false
  let unsubscribe: (() => void) | undefined

  const sync = (target: AbstractAgent) => {
    messages.value = target.messages.slice()
  }

  watch(
    current,
    (target, old) => {
      unsubscribe?.()
      unsubscribe = undefined
      if (old && status.value === 'running') {
        aborted = true
        old.abortRun()
      }
      token++
      status.value = 'idle'
      error.value = undefined
      messages.value = target ? target.messages.slice() : []
      state.value = target?.state
      if (!target) return

      unsubscribe = target.subscribe({
        onMessagesChanged: (params) => {
          messages.value = params.messages.slice()
        },
        onStateChanged: (params) => {
          state.value = params.state
        },
      }).unsubscribe
    },
    { immediate: true }
  )

  const fail = (err: unknown) => {
    const e = toError(err)
    status.value = 'error'
    error.value = e
    options.onError?.(e)
  }

  /** 运行一次 agent，返回留给前端执行的工具调用 id */
  const runOnce = async (
    target: AbstractAgent,
    tools: readonly AgentChatTool[]
  ): Promise<string[]> => {
    let pendingIds: string[] = []
    let runError: Error | undefined
    try {
      await target.runAgent(
        {
          tools: tools.map(({ name, description, parameters }): Tool => ({
            name,
            description,
            parameters: parameters ?? EMPTY_PARAMETERS,
          })),
          context: [...(toValue(options.context) ?? [])],
        },
        {
          onRunFinishedEvent: (params) => {
            if (params.outcome === 'success') {
              pendingIds = params.pendingToolCallIds
            }
          },
          onRunErrorEvent: (params) => {
            // 中止时 HttpAgent 也会产生 RUN_ERROR，不算失败
            if (!aborted) runError = new Error(params.event.message)
          },
        }
      )
    } catch (err) {
      if (!aborted) throw err
    }
    if (runError) throw runError
    return pendingIds
  }

  const executeTool = async (
    target: AbstractAgent,
    call: ToolCall,
    tool: AgentChatTool
  ) => {
    let content: string
    let message: string | undefined
    try {
      const args = parseToolArgs(call.function.arguments)
      content = stringifyToolResult(await tool.handler(args))
    } catch (err) {
      message = toError(err).message
      content = `Error: ${message}`
    }
    target.addMessage({
      id: generateId(),
      role: 'tool',
      toolCallId: call.id,
      content,
      ...(message === undefined ? {} : { error: message }),
    })
    sync(target)
  }

  const run = async () => {
    const target = current()
    if (!target || status.value === 'running' || target.isRunning) return

    const id = ++token
    const alive = () => id === token && !aborted
    aborted = false
    error.value = undefined
    status.value = 'running'

    try {
      const maxRounds =
        toValue(options.maxToolRounds) ?? DEFAULT_MAX_TOOL_ROUNDS
      for (let round = 0; ; round++) {
        const tools = toValue(options.tools) ?? []
        const pendingIds = await runOnce(target, tools)
        if (!alive()) break

        const handlers = new Map(tools.map((tool) => [tool.name, tool]))
        const calls = findPendingToolCalls(
          target.messages,
          pendingIds,
          new Set(handlers.keys())
        )
        if (!calls.length) break
        if (round >= maxRounds) {
          throw new Error(`前端工具已连续执行 ${maxRounds} 轮，停止自动继续`)
        }

        // 中止时也把这一轮的工具执行完，避免留下没有结果的调用
        for (const call of calls) {
          await executeTool(target, call, handlers.get(call.function.name)!)
        }
        if (!alive()) break
      }
      if (id === token) status.value = 'idle'
    } catch (err) {
      if (id === token) fail(err)
    }
  }

  const send = async (content: string) => {
    const target = current()
    if (!target || !content || status.value === 'running' || target.isRunning)
      return
    target.addMessage({ id: generateId(), role: 'user', content })
    sync(target)
    await run()
  }

  const abort = () => {
    const target = current()
    if (!target || status.value !== 'running') return
    aborted = true
    target.abortRun()
  }

  const clear = () => {
    const target = current()
    if (!target) return
    abort()
    token++
    target.setMessages([])
    target.threadId = generateId()
    sync(target)
    status.value = 'idle'
    error.value = undefined
  }

  tryOnScopeDispose(() => {
    abort()
    token++
    unsubscribe?.()
  })

  return {
    messages,
    state,
    status,
    isRunning,
    error,
    send,
    run,
    abort,
    clear,
  }
}
