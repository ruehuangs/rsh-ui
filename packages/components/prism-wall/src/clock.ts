import { onBeforeUnmount, onMounted, shallowRef, toValue, watch } from 'vue'

import type { MaybeRefOrGetter } from 'vue'

/** 可显示的时间值：Date、时间戳（ms）或 Date 能解析的字符串 */
export type PrismDateValue = Date | number | string

const pad = (n: number, len = 2) => String(n).padStart(len, '0')

const TOKEN = /\[([^\]]*)]|YYYY|YY|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|A/g

/**
 * 按格式输出本地时间，占位符：
 * YYYY / YY 年，MM / M 月，DD / D 日，HH / H 24 小时，hh / h 12 小时，
 * mm / m 分，ss / s 秒，A 上午 / 下午（AM / PM）。方括号里的内容原样输出。
 * 无效日期返回空字符串。
 */
export function formatPrismDate(value: PrismDateValue, format: string) {
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const h = d.getHours()
  const h12 = h % 12 || 12
  const map: Record<string, string> = {
    YYYY: pad(d.getFullYear(), 4),
    YY: pad(d.getFullYear() % 100),
    MM: pad(d.getMonth() + 1),
    M: String(d.getMonth() + 1),
    DD: pad(d.getDate()),
    D: String(d.getDate()),
    HH: pad(h),
    H: String(h),
    hh: pad(h12),
    h: String(h12),
    mm: pad(d.getMinutes()),
    m: String(d.getMinutes()),
    ss: pad(d.getSeconds()),
    s: String(d.getSeconds()),
    A: h < 12 ? 'AM' : 'PM',
  }
  return format.replace(TOKEN, (match, escaped?: string) =>
    escaped !== undefined ? escaped : map[match]
  )
}

/**
 * 当前时间，在 active 为 true 时每到整秒更新一次。
 * 挂载后才开始计时，卸载时停止。
 */
export function useNow(active: MaybeRefOrGetter<boolean>) {
  const now = shallowRef(new Date())
  let timer: ReturnType<typeof setTimeout> | undefined
  let mounted = false

  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  const tick = () => {
    now.value = new Date()
    // 对齐到下一个整秒，多等几毫秒避免落在上一秒
    timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5)
  }
  const sync = () => {
    stop()
    if (toValue(active)) tick()
  }

  watch(
    () => toValue(active),
    () => mounted && sync()
  )
  onMounted(() => {
    mounted = true
    sync()
  })
  onBeforeUnmount(stop)

  return now
}
