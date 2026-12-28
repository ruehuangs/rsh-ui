import { effectScope, nextTick, shallowRef, watch } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAgentChat } from '../use-agent-chat'
import {
  findPendingToolCalls,
  parseToolArgs,
  stringifyToolResult,
} from '../use-agent-chat/utils'
import { createSseAgent, runEvents } from './sse-agent'

import type { Message } from '@ag-ui/client'
import type { AgentChatTool, UseAgentChatOptions } from '../use-agent-chat'

const scopes: ReturnType<typeof effectScope>[] = []
afterEach(() => scopes.splice(0).forEach((scope) => scope.stop()))

const setup = (
  agent: Parameters<typeof useAgentChat>[0],
  options?: UseAgentChatOptions
) => {
  const scope = effectScope()
  scopes.push(scope)
  return scope.run(() => useAgentChat(agent, options))!
}

const textOf = (messages: readonly Message[]) =>
  messages.map((m) => [m.role, m.content])

describe('useAgentChat', () => {
  it('streams assistant text into messages', async () => {
    const { agent, inputs } = createSseAgent(
      (input) => runEvents(input, { text: ['你', '好'] }),
      { delay: 5 }
    )
    const chat = setup(agent)
    const seen: unknown[] = []
    watch(chat.messages, (messages) => seen.push(messages[1]?.content), {
      flush: 'sync',
    })

    const done = chat.send('hi')
    expect(chat.status.value).toBe('running')
    expect(chat.isRunning.value).toBe(true)
    expect(textOf(chat.messages.value)).toEqual([['user', 'hi']])

    await done
    expect(seen).toContain('你')
    expect(seen.at(-1)).toBe('你好')
    expect(chat.status.value).toBe('idle')
    expect(textOf(chat.messages.value)).toEqual([
      ['user', 'hi'],
      ['assistant', '你好'],
    ])
    expect(inputs[0].messages).toMatchObject([{ role: 'user', content: 'hi' }])
  })

  it('ignores empty content and sends while running', async () => {
    const { agent, inputs } = createSseAgent((input) =>
      runEvents(input, { text: ['ok'] })
    )
    const chat = setup(agent)
    await chat.send('')
    expect(inputs).toHaveLength(0)

    const first = chat.send('a')
    await chat.send('b')
    await first
    expect(inputs).toHaveLength(1)
    expect(textOf(chat.messages.value)).toEqual([
      ['user', 'a'],
      ['assistant', 'ok'],
    ])
  })

  it('sends tools and context, runs frontend tools and continues', async () => {
    const { agent, inputs } = createSseAgent((input, index) =>
      index === 0
        ? runEvents(input, {
            toolCalls: [
              { id: 't1', name: 'get_weather', args: '{"city":"杭州"}' },
            ],
          })
        : runEvents(input, { text: ['晴'] })
    )
    const handler = vi.fn(({ city }: { city: string }) => ({ city, sky: '晴' }))
    const tools: AgentChatTool[] = [
      { name: 'get_weather', description: '查天气', handler },
    ]
    const chat = setup(agent, {
      tools,
      context: [{ description: '城市', value: '杭州' }],
    })

    await chat.send('天气？')
    expect(handler).toHaveBeenCalledWith({ city: '杭州' })
    expect(inputs).toHaveLength(2)
    expect(inputs[0].tools).toEqual([
      {
        name: 'get_weather',
        description: '查天气',
        parameters: { type: 'object', properties: {} },
      },
    ])
    expect(inputs[0].context).toEqual([{ description: '城市', value: '杭州' }])
    expect(inputs[1].messages.at(-1)).toMatchObject({
      role: 'tool',
      toolCallId: 't1',
      content: '{"city":"杭州","sky":"晴"}',
    })
    expect(chat.messages.value.at(-1)).toMatchObject({
      role: 'assistant',
      content: '晴',
    })
    expect(chat.status.value).toBe('idle')
  })

  it('reports tool errors back to the agent', async () => {
    const { agent, inputs } = createSseAgent((input, index) =>
      index === 0
        ? runEvents(input, {
            toolCalls: [{ id: 't1', name: 'fail', args: '' }],
          })
        : runEvents(input, { text: ['抱歉'] })
    )
    const chat = setup(agent, {
      tools: [
        {
          name: 'fail',
          description: '',
          handler: () => {
            throw new Error('nope')
          },
        },
      ],
    })

    await chat.send('go')
    expect(inputs[1].messages.at(-1)).toMatchObject({
      role: 'tool',
      toolCallId: 't1',
      content: 'Error: nope',
      error: 'nope',
    })
    expect(chat.status.value).toBe('idle')
  })

  it('leaves tool calls without a handler to the agent', async () => {
    const { agent, inputs } = createSseAgent((input) =>
      runEvents(input, {
        toolCalls: [{ id: 't1', name: 'backend_tool', args: '{}' }],
      })
    )
    const chat = setup(agent, {
      tools: [{ name: 'other', description: '', handler: vi.fn() }],
    })
    await chat.send('go')
    expect(inputs).toHaveLength(1)
    expect(chat.status.value).toBe('idle')
  })

  it('stops after maxToolRounds', async () => {
    const { agent, inputs } = createSseAgent((input, index) =>
      runEvents(input, {
        toolCalls: [{ id: `t${index}`, name: 'loop', args: '{}' }],
      })
    )
    const onError = vi.fn()
    const handler = vi.fn(() => 'again')
    const chat = setup(agent, {
      tools: [{ name: 'loop', description: '', handler }],
      maxToolRounds: 2,
      onError,
    })

    await chat.send('go')
    expect(handler).toHaveBeenCalledTimes(2)
    expect(inputs).toHaveLength(3)
    expect(chat.status.value).toBe('error')
    expect(chat.error.value?.message).toContain('2 轮')
    expect(onError).toHaveBeenCalledWith(chat.error.value)
  })

  it('turns RUN_ERROR into error status', async () => {
    const { agent } = createSseAgent((input) => [
      { type: 'RUN_STARTED', threadId: input.threadId, runId: input.runId },
      { type: 'RUN_ERROR', message: 'boom' },
    ])
    const onError = vi.fn()
    const chat = setup(agent, { onError })

    await chat.send('go')
    expect(chat.status.value).toBe('error')
    expect(chat.error.value?.message).toBe('boom')
    expect(onError).toHaveBeenCalledOnce()
  })

  it('turns request failures into error status and retries with run()', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let fail = true
    const { agent, inputs } = createSseAgent((input) => {
      if (fail) throw new Error('offline')
      return runEvents(input, { text: ['ok'] })
    })
    const chat = setup(agent)

    await chat.send('go')
    expect(chat.status.value).toBe('error')
    expect(chat.error.value?.message).toBe('offline')

    fail = false
    await chat.run()
    expect(chat.status.value).toBe('idle')
    expect(chat.error.value).toBeUndefined()
    expect(inputs.at(-1)?.messages).toHaveLength(1)
    expect(textOf(chat.messages.value)).toEqual([
      ['user', 'go'],
      ['assistant', 'ok'],
    ])
  })

  it('aborts a running stream and keeps received text', async () => {
    const { agent } = createSseAgent(
      (input) =>
        runEvents(input, { text: Array.from({ length: 50 }, () => 'x') }),
      { delay: 5 }
    )
    const onError = vi.fn()
    const chat = setup(agent, { onError })

    const done = chat.send('go')
    await vi.waitFor(() => expect(chat.messages.value[1]?.content).toBeTruthy())
    chat.abort()
    await done

    expect(chat.status.value).toBe('idle')
    expect(chat.error.value).toBeUndefined()
    expect(onError).not.toHaveBeenCalled()
    const text = chat.messages.value[1].content as string
    expect(text.length).toBeGreaterThan(0)
    expect(text.length).toBeLessThan(50)
    expect(agent.isRunning).toBe(false)
  })

  it('clear() starts a new thread', async () => {
    const { agent } = createSseAgent((input) =>
      runEvents(input, { text: ['ok'] })
    )
    const chat = setup(agent)
    await chat.send('go')
    const threadId = agent.threadId

    chat.clear()
    expect(chat.messages.value).toEqual([])
    expect(agent.messages).toEqual([])
    expect(agent.threadId).not.toBe(threadId)
  })

  it('follows agent changes and unsubscribes on dispose', async () => {
    const a = createSseAgent((input) => runEvents(input, { text: ['a'] }))
    const b = createSseAgent((input) => runEvents(input, { text: ['b'] }))
    b.agent.setMessages([{ id: 'old', role: 'user', content: '历史' }])
    const agent = shallowRef(a.agent)
    const chat = setup(agent)
    await chat.send('1')
    expect(chat.messages.value).toHaveLength(2)

    agent.value = b.agent
    await nextTick()
    expect(textOf(chat.messages.value)).toEqual([['user', '历史']])

    scopes.pop()!.stop()
    expect(b.agent.subscribers).toHaveLength(0)
  })
})

describe('use-agent-chat utils', () => {
  const messages: Message[] = [
    {
      id: 'a',
      role: 'assistant',
      toolCalls: [
        { id: 't1', type: 'function', function: { name: 'x', arguments: '' } },
        { id: 't2', type: 'function', function: { name: 'x', arguments: '' } },
        { id: 't3', type: 'function', function: { name: 'y', arguments: '' } },
      ],
    },
    { id: 'r', role: 'tool', toolCallId: 't1', content: 'done' },
  ]

  it('finds unanswered calls with handlers in pending order', () => {
    const calls = findPendingToolCalls(
      messages,
      ['t3', 't2', 't1', 'missing'],
      new Set(['x'])
    )
    expect(calls.map((c) => c.id)).toEqual(['t2'])
  })

  it('parses tool args', () => {
    expect(parseToolArgs('')).toEqual({})
    expect(parseToolArgs('{"a":1}')).toEqual({ a: 1 })
    expect(() => parseToolArgs('[1]')).toThrow(TypeError)
    expect(() => parseToolArgs('{')).toThrow(SyntaxError)
  })

  it('stringifies tool results', () => {
    expect(stringifyToolResult(undefined)).toBe('')
    expect(stringifyToolResult('text')).toBe('text')
    expect(stringifyToolResult({ a: 1 })).toBe('{"a":1}')
    expect(stringifyToolResult(null)).toBe('null')
  })
})
