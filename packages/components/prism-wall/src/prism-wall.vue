<template>
  <div ref="containerRef" :class="ns.b()" :style="{ aspectRatio }">
    <canvas v-show="supported" ref="canvasRef" :class="ns.e('canvas')" />
    <slot v-if="!supported" name="fallback" />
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
import { useNamespace } from '@rsh-ui/hooks'
import { resolvePattern } from './pattern'
import { prismWallEmits } from './prism-wall'
import { PrismWallScene, wallSize } from './scene'

import type { PrismWallProps } from './prism-wall'

defineOptions({
  name: 'RshPrismWall',
})

const props = withDefaults(defineProps<PrismWallProps>(), {
  columns: 16,
  rows: 12,
  colors: () => ['#f1ece4', '#e2483d', '#1e3557'],
  edgeColor: '#2b2b2e',
  cameraTarget: () => [0, 0, 0],
  fov: 35,
  duration: 600,
  stagger: 30,
})
const emit = defineEmits(prismWallEmits)

const ns = useNamespace('prism-wall')
const containerRef = useTemplateRef<HTMLDivElement>('containerRef')
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvasRef')
const supported = shallowRef(true)
const reducedMotion = usePreferredReducedMotion()

const toCount = (n: number) => Math.max(1, Math.floor(n) || 1)
const rows = computed(() => toCount(props.rows))
const columns = computed(() => toCount(props.columns))
const faces = computed(() =>
  resolvePattern(props.pattern, rows.value, columns.value)
)

/** 容器没有设定高度时，按墙面比例撑开 */
const aspectRatio = computed(() => {
  const { width, height } = wallSize(rows.value, columns.value)
  return `${width} / ${height}`
})

let wall: PrismWallScene | undefined

const flipOptions = () => ({
  duration: reducedMotion.value === 'reduce' ? 0 : Math.max(0, props.duration),
  stagger: Math.max(0, props.stagger),
})

const syncGrid = () => {
  wall?.setGrid(rows.value, columns.value)
  wall?.setFaces(faces.value, flipOptions())
}
const syncColors = () => {
  const [c0, c1, c2] = props.colors
  wall?.setColors([c0, c1, c2], props.edgeColor)
}
const syncCamera = () =>
  wall?.setCamera(props.cameraPosition, props.cameraTarget, props.fov)

watch([rows, columns], syncGrid)
watch(faces, (f) => wall?.setFaces(f, flipOptions()))
watch(() => [...props.colors, props.edgeColor].join(), syncColors)
watch(
  () => [props.cameraPosition?.join(), props.cameraTarget.join(), props.fov],
  syncCamera
)

onMounted(() => {
  try {
    wall = new PrismWallScene(canvasRef.value!)
  } catch (err) {
    supported.value = false
    console.error('[RshPrismWall] WebGL is not available', err)
    return
  }
  wall.onFinish = () => emit('finish')
  const { width, height } = containerRef.value!.getBoundingClientRect()
  wall.resize(width, height, window.devicePixelRatio)
  syncColors()
  syncCamera()
  syncGrid()
})

useResizeObserver(containerRef, ([entry]) => {
  const { width, height } = entry.contentRect
  wall?.resize(width, height, window.devicePixelRatio)
})

onBeforeUnmount(() => {
  wall?.dispose()
  wall = undefined
})
</script>
