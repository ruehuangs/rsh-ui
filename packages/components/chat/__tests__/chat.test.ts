import { h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSseAgent, runEvents } from '@rsh-ui/hooks/__tests__/sse-agent'
import Chat from '../src/chat.vue'
import { buildChatItems, contentText } from '../src/items'

import type { VueWrapper } from '@vue/test-utils'
import type { Message } from '@ag-ui/client'

const wrappers: VueWrapper[] = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const mountChat = (props: Record<string, unknown> = {}, slots = {}) => {
  const wrapper = mount(Chat, { props, slots })
  wrappers.push(wrapper)
  return wrapper
}

const type = async (wrapper: VueWrapper, text: string) => {
  const input = wrapper.find('textarea')
  await input.setValue(text)
  await input.trigger('keydown', { key: 'Enter' })
}

describe('Chat', () => {
  it('renders and disables input without agent', () => {
    const wrapper = mountChat()
    expect(wrapper.classes()).toContain('rsh-chat')
    expect(wrapper.find('textarea').element.disabled).toBe(true)
    expect(wrapper.find('button[type="submit"]').classes()).toContain(
      'is-disabled'
    )
  })

  it('renders empty slot', () => {
    const wrapper = mountChat({}, { empty: () => '开始对话' })
    expect(wrapper.find('.rsh-chat__empty').text()).toBe('开始对话')
  })

  it('sends on Enter and streams the reply', async () => {
    const { agent } = createSseAgent(
      (input) => runEvents(input, { text: ['你', '好'] }),
      { delay: 5 }
    )
    const wrapper = mountChat({ agent })

    await type(wrapper, '  hi  ')
    expect(wrapper.emitted('send')).toEqual([['hi']])
    expect(wrapper.find('textarea').element.value).toBe('')
    expect(wrapper.classes()).toContain('is-running')
    expect(wrapper.find('.rsh-chat__message--user').text()).toBe('hi')
    // 还没有输出：显示等待中的光标
    expect(wrapper.find('.rsh-chat__message.is-streaming').exists()).toBe(true)
    // 运行中显示停止按钮
    expect(wrapper.find('button[type="submit"]').exists()).toBe(false)

    await vi.waitFor(() =>
      expect(wrapper.classes()).not.toContain('is-running')
    )
    await flushPromises()
    expect(wrapper.find('.rsh-chat__message--assistant').text()).toBe('你好')
    expect(wrapper.find('.is-streaming').exists()).toBe(false)
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
  })

  it('does not send on Shift+Enter or while composing', async () => {
    const { agent, inputs } = createSseAgent((input) =>
      runEvents(input, { text: ['ok'] })
    )
    const wrapper = mountChat({ agent })
    const input = wrapper.find('textarea')
    await input.setValue('hi')
    await input.trigger('keydown', { key: 'Enter', shiftKey: true })
    await input.trigger('keydown', { key: 'Enter', isComposing: true })
    await flushPromises()
    expect(inputs).toHaveLength(0)
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it('stops a running reply', async () => {
    const { agent } = createSseAgent(
      (input) =>
        runEvents(input, { text: Array.from({ length: 50 }, () => 'x') }),
      { delay: 5 }
    )
    const wrapper = mountChat({ agent })
    await type(wrapper, 'go')
    await vi.waitFor(() =>
      expect(wrapper.find('.rsh-chat__message--assistant').text()).toBeTruthy()
    )

    await wrapper.find('.rsh-chat__footer button').trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.classes()).not.toContain('is-running')
    )
    expect(wrapper.find('.rsh-chat__error').exists()).toBe(false)
    const text = wrapper.find('.rsh-chat__message--assistant').text()
    expect(text.length).toBeGreaterThan(0)
    expect(text.length).toBeLessThan(50)
  })

  it('shows errors and retries', async () => {
    let fail = true
    const { agent, inputs } = createSseAgent((input) =>
      fail
        ? [
            {
              type: 'RUN_STARTED',
              threadId: input.threadId,
              runId: input.runId,
            },
            { type: 'RUN_ERROR', message: 'boom' },
          ]
        : runEvents(input, { text: ['ok'] })
    )
    const wrapper = mountChat({ agent, retryText: 'again' })
    await type(wrapper, 'go')
    await vi.waitFor(() =>
      expect(wrapper.find('.rsh-chat__error').exists()).toBe(true)
    )
    expect(wrapper.find('.rsh-chat__error-text').text()).toBe('boom')
    expect(wrapper.emitted('error')?.[0][0]).toBeInstanceOf(Error)

    fail = false
    const retry = wrapper.find('.rsh-chat__error button')
    expect(retry.text()).toBe('again')
    await retry.trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.find('.rsh-chat__message--assistant').text()).toBe('ok')
    )
    expect(wrapper.find('.rsh-chat__error').exists()).toBe(false)
    expect(inputs).toHaveLength(2)
  })

  it('renders tool calls with results', async () => {
    const { agent } = createSseAgent((input, index) =>
      index === 0
        ? runEvents(input, {
            toolCalls: [{ id: 't1', name: 'add', args: '{"a":1,"b":2}' }],
          })
        : runEvents(input, { text: ['3'] })
    )
    const wrapper = mountChat({
      agent,
      tools: [
        {
          name: 'add',
          description: '',
          handler: ({ a, b }: { a: number; b: number }) => a + b,
        },
      ],
    })
    await type(wrapper, '1+2')
    await vi.waitFor(() =>
      expect(wrapper.findAll('.rsh-chat__message--assistant')).toHaveLength(2)
    )

    const tool = wrapper.find('.rsh-chat__tool')
    expect(tool.classes()).toContain('is-done')
    expect(tool.find('.rsh-chat__tool-name').text()).toBe('add')
    expect(tool.find('.rsh-chat__tool-args').text()).toBe('{"a":1,"b":2}')
    expect(tool.find('.rsh-chat__tool-result').text()).toBe('3')
  })

  it('supports message and tool-call slots', async () => {
    const { agent } = createSseAgent((input, index) =>
      index === 0
        ? runEvents(input, {
            text: ['查一下'],
            toolCalls: [{ id: 't1', name: 'noop', args: '' }],
          })
        : runEvents(input, { text: ['好了'] })
    )
    const wrapper = mountChat(
      {
        agent,
        tools: [{ name: 'noop', description: '', handler: () => 'ok' }],
      },
      {
        message: ({ item }: { item: { role: string; content: string } }) =>
          h('b', `${item.role}:${item.content}`),
        'tool-call': ({ toolCall }: { toolCall: { name: string } }) =>
          h('i', toolCall.name),
      }
    )
    await type(wrapper, 'hi')
    await vi.waitFor(() =>
      expect(wrapper.findAll('b').map((b) => b.text())).toEqual([
        'user:hi',
        'assistant:查一下',
        'assistant:好了',
      ])
    )
    expect(wrapper.find('.rsh-chat__tool i').text()).toBe('noop')
  })

  it('exposes clear()', async () => {
    const { agent } = createSseAgent((input) =>
      runEvents(input, { text: ['ok'] })
    )
    const wrapper = mountChat({ agent })
    await type(wrapper, 'go')
    await vi.waitFor(() =>
      expect(wrapper.classes()).not.toContain('is-running')
    )

    wrapper.vm.clear()
    await flushPromises()
    expect(wrapper.findAll('.rsh-chat__message')).toHaveLength(0)
  })
})

describe('chat items', () => {
  it('merges tool results and hides other roles', () => {
    const messages: Message[] = [
      { id: 's', role: 'system', content: 'sys' },
      {
        id: 'u',
        role: 'user',
        content: [
          { type: 'text', text: 'a' },
          { type: 'image', source: { type: 'url', value: 'x' } },
          { type: 'text', text: 'b' },
        ],
      } as Message,
      {
        id: 'a',
        role: 'assistant',
        toolCalls: [
          {
            id: 't1',
            type: 'function',
            function: { name: 'x', arguments: '{}' },
          },
          {
            id: 't2',
            type: 'function',
            function: { name: 'y', arguments: '' },
          },
          {
            id: 't3',
            type: 'function',
            function: { name: 'z', arguments: '' },
          },
        ],
      },
      { id: 'r1', role: 'tool', toolCallId: 't1', content: 'ok' },
      { id: 'r2', role: 'tool', toolCallId: 't2', content: '', error: 'bad' },
    ]
    expect(buildChatItems(messages)).toEqual([
      { id: 'u', role: 'user', content: 'ab', toolCalls: [] },
      {
        id: 'a',
        role: 'assistant',
        content: '',
        toolCalls: [
          {
            id: 't1',
            name: 'x',
            arguments: '{}',
            result: 'ok',
            error: undefined,
            status: 'done',
          },
          {
            id: 't2',
            name: 'y',
            arguments: '',
            result: '',
            error: 'bad',
            status: 'error',
          },
          {
            id: 't3',
            name: 'z',
            arguments: '',
            result: undefined,
            error: undefined,
            status: 'pending',
          },
        ],
      },
    ])
  })

  it('reads text content', () => {
    expect(contentText(undefined)).toBe('')
    expect(contentText('hi')).toBe('hi')
  })
})
