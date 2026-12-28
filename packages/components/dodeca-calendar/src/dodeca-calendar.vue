<template>
  <div
    ref="containerRef"
    :class="[
      ns.b(),
      ns.is('draggable', draggable && rotatable && zoomedMonth === null),
      ns.is('hovering', hovering),
      ns.is('dragging', dragging),
    ]"
  >
    <canvas
      v-show="supported"
      ref="canvasRef"
      :class="ns.e('canvas')"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @pointerleave="onPointerLeave"
    />
    <slot v-if="!supported && !panelVisible" name="fallback" />
    <Transition :name="ns.b('fade')" @after-enter="panelRef?.focus()">
      <MonthPanel
        v-if="panelVisible && zoomedMonth !== null"
        ref="panelRef"
        :year="displayYear"
        :month="zoomedMonth"
        :selected="selected"
        :first-day-of-week="firstDay"
        :today="today"
        @pick="pick"
        @navigate="navigate"
        @today="goToday"
        @close="setMonth(null)"
      >
        <template v-if="$slots['date-cell']" #date-cell="scope">
          <slot name="date-cell" v-bind="scope" />
        </template>
      </MonthPanel>
    </Transition>
  </div>
</template>

<script lang="ts" setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { UPDATE_MODEL_EVENT } from '@rsh-ui/constants'
import { useNamespace } from '@rsh-ui/hooks'
import { localDate, normalizeFirstDayOfWeek, toDate } from './calendar'
import { dodecaCalendarEmits, normalizeMonth } from './dodeca-calendar'
import { readDodecaTheme } from './face-texture'
import MonthPanel from './month-panel.vue'
import { DodecaCalendarScene } from './scene'

import type {
  DodecaCalendarProps,
  DodecaDateCellScope,
} from './dodeca-calendar'

defineOptions({
  name: 'RshDodecaCalendar',
})

const props = withDefaults(defineProps<DodecaCalendarProps>(), {
  modelValue: undefined,
  year: undefined,
  month: undefined,
  firstDayOfWeek: 1,
  folded: true,
  duration: 1200,
  draggable: true,
})
const emit = defineEmits(dodecaCalendarEmits)
defineSlots<{
  /** 自定义月视图中日期单元格的内容 */
  'date-cell'?: (scope: DodecaDateCellScope) => any
  /** 浏览器不支持 WebGL 时显示 */
  fallback?: () => any
}>()

/** 移动超过这个距离（px）算拖拽，否则算点击 */
const TAP_SLOP = 5

const ns = useNamespace('dodeca-calendar')
const containerRef = useTemplateRef<HTMLDivElement>('containerRef')
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvasRef')
const panelRef = useTemplateRef<InstanceType<typeof MonthPanel>>('panelRef')
const supported = shallowRef(true)
/** 完全折好、没有推近，可以拖拽 */
const rotatable = shallowRef(false)
const dragging = shallowRef(false)
/** 指针停在某一面上 */
const hovering = shallowRef(false)
const reducedMotion = usePreferredReducedMotion()

const today = shallowRef(new Date())
const firstDay = computed(() => normalizeFirstDayOfWeek(props.firstDayOfWeek))
/** 选中的日期。不绑定 v-model 时也能选 */
const selected = shallowRef(toDate(props.modelValue))
const displayYear = shallowRef(
  props.year ?? selected.value?.getFullYear() ?? today.value.getFullYear()
)
/** 推近的月份 1 ~ 12，null 为全貌 */
const zoomedMonth = shallowRef(normalizeMonth(props.month))
/** 推近动画结束后才显示月视图 */
const panelVisible = shallowRef(false)

let scene: DodecaCalendarScene | undefined

const animationTime = () =>
  reducedMotion.value === 'reduce' ? 0 : Math.max(0, props.duration)

const setYear = (year: number) => {
  if (year === displayYear.value) return
  displayYear.value = year
  emit('update:year', year)
}

/** 推近到某个月（1 ~ 12）或拉远（null）。notify 为 false 时是在跟随 props，不再通知 */
const setMonth = (month: number | null, notify = true) => {
  if (month === zoomedMonth.value) return
  const switching = month !== null && zoomedMonth.value !== null
  zoomedMonth.value = month
  if (notify) emit('update:month', month)
  if (month === null) {
    panelVisible.value = false
  } else if (!scene) {
    // 没有 WebGL：直接显示月视图
    panelVisible.value = true
  }
  if (!switching) {
    rotatable.value = false
    setHover(-1)
  }
  scene?.setFocus(month === null ? null : month - 1, animationTime())
}

const goTo = (year: number, month: number) => {
  setYear(year)
  setMonth(month)
}

/** 选中某一天；点到上月 / 下月的日期时一并切换过去 */
const pick = (date: Date) => {
  selected.value = date
  emit(UPDATE_MODEL_EVENT, date)
  goTo(date.getFullYear(), date.getMonth() + 1)
}

const navigate = (offset: number) => {
  const date = localDate(displayYear.value, zoomedMonth.value! - 1 + offset, 1)
  goTo(date.getFullYear(), date.getMonth() + 1)
}

/** 与 Element 一致：回到今天所在的月份并选中今天 */
const goToday = () => {
  const now = new Date()
  today.value = now
  pick(localDate(now.getFullYear(), now.getMonth(), now.getDate()))
}

const syncMonths = () => {
  if (!scene || !containerRef.value) return
  scene.setMonths({
    year: displayYear.value,
    theme: readDodecaTheme(containerRef.value),
    today: today.value,
    selected: selected.value,
    firstDayOfWeek: firstDay.value,
  })
}

/** canvas 不会自己加载网页字体：先显式加载，加载完再重画 */
const loadFonts = () => {
  if (typeof document === 'undefined' || !document.fonts) return
  const { fontFamily } = readDodecaTheme(containerRef.value!)
  Promise.all(
    [400, 500].map((weight) =>
      document.fonts.load(`${weight} 16px ${fontFamily}`)
    )
  )
    .then(syncMonths)
    .catch(() => {})
}

watch(
  () => props.modelValue,
  (value) => {
    selected.value = toDate(value)
    // 与 Element 一致：绑定值决定显示的年份和月份
    if (!selected.value) return
    setYear(selected.value.getFullYear())
    if (zoomedMonth.value !== null) setMonth(selected.value.getMonth() + 1)
  }
)
watch(
  () => props.year,
  (year) => {
    if (year !== undefined) displayYear.value = year
  }
)
watch(
  () => props.month,
  (month) => setMonth(normalizeMonth(month), false)
)
watch([displayYear, selected, firstDay], syncMonths)
watch(
  () => props.folded,
  (folded) => {
    if (zoomedMonth.value === null) rotatable.value = false
    scene?.setFolded(folded, animationTime())
  }
)

onMounted(() => {
  try {
    scene = new DodecaCalendarScene(canvasRef.value!)
  } catch (err) {
    supported.value = false
    panelVisible.value = zoomedMonth.value !== null
    console.error('[RshDodecaCalendar] WebGL is not available', err)
    return
  }
  scene.setFolded(props.folded, 0)
  if (zoomedMonth.value !== null) scene.setFocus(zoomedMonth.value - 1, 0)
  rotatable.value = scene.rotatable
  panelVisible.value = scene.focused
  scene.onFinish = () => {
    rotatable.value = scene?.rotatable ?? false
    if (zoomedMonth.value !== null && scene?.focused) panelVisible.value = true
    emit('finish')
  }
  const { width, height } = containerRef.value!.getBoundingClientRect()
  scene.resize(width, height, window.devicePixelRatio)
  syncMonths()
  loadFonts()
  scene.load().catch((err) => {
    console.error('[RshDodecaCalendar] failed to load the model', err)
  })
})

useResizeObserver(containerRef, ([entry]) => {
  const { width, height } = entry.contentRect
  scene?.resize(width, height, window.devicePixelRatio)
})

let pointer:
  | {
      id: number
      startX: number
      startY: number
      x: number
      y: number
      time: number
      moved: boolean
    }
  | undefined
let hoverMonth = -1

/** 只有显示全貌时才能点选、拖拽 */
const interactive = () => !!scene && zoomedMonth.value === null

/** 指针位置换成归一化设备坐标 */
const toNdc = (evt: PointerEvent): [number, number] => {
  const rect = canvasRef.value!.getBoundingClientRect()
  return [
    ((evt.clientX - rect.left) / rect.width) * 2 - 1,
    -((evt.clientY - rect.top) / rect.height) * 2 + 1,
  ]
}

const setHover = (month: number) => {
  if (month === hoverMonth) return
  hoverMonth = month
  hovering.value = month >= 0
  scene?.setHover(month)
}

const onPointerDown = (evt: PointerEvent) => {
  if (!interactive() || pointer) return
  if (evt.pointerType === 'mouse' && evt.button !== 0) return
  try {
    // 拖出画布也能继续转；指针已经抬起时会抛错，忽略即可
    canvasRef.value!.setPointerCapture(evt.pointerId)
  } catch {}
  pointer = {
    id: evt.pointerId,
    startX: evt.clientX,
    startY: evt.clientY,
    x: evt.clientX,
    y: evt.clientY,
    time: evt.timeStamp,
    moved: false,
  }
}

const onPointerMove = (evt: PointerEvent) => {
  if (!scene) return
  if (!pointer) {
    if (evt.pointerType === 'mouse' && interactive()) {
      setHover(scene.pickMonth(...toNdc(evt)))
    }
    return
  }
  if (evt.pointerId !== pointer.id) return
  if (
    !pointer.moved &&
    Math.hypot(evt.clientX - pointer.startX, evt.clientY - pointer.startY) >
      TAP_SLOP
  ) {
    pointer.moved = true
    if (props.draggable && scene.rotatable) {
      dragging.value = true
      setHover(-1)
      scene.dragStart()
    }
  }
  if (dragging.value) {
    scene.drag(
      evt.clientX - pointer.x,
      evt.clientY - pointer.y,
      evt.timeStamp - pointer.time
    )
  }
  pointer.x = evt.clientX
  pointer.y = evt.clientY
  pointer.time = evt.timeStamp
}

const onPointerUp = (evt: PointerEvent) => {
  if (evt.pointerId !== pointer?.id) return
  const { moved, time } = pointer
  pointer = undefined
  if (dragging.value) {
    scene?.dragEnd(evt.timeStamp - time)
    dragging.value = false
  } else if (!moved && evt.type === 'pointerup' && scene && interactive()) {
    // 点中某一面：展开并推近到这个月
    const month = scene.pickMonth(...toNdc(evt))
    if (month >= 0) {
      setHover(-1)
      setMonth(month + 1)
    }
  }
}

const onPointerLeave = () => {
  if (!pointer) setHover(-1)
}

onBeforeUnmount(() => {
  scene?.dispose()
  scene = undefined
})
</script>
