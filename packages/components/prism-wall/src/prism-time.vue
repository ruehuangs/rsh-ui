<template>
  <prism-text v-bind="textProps" :text="text">
    <template v-if="$slots.fallback" #fallback>
      <slot name="fallback" />
    </template>
  </prism-text>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { formatPrismDate, useNow } from './clock'
import { omitProps } from './prism-text'
import PrismText from './prism-text.vue'

import type { PrismClockProps } from './prism-text'

defineOptions({
  name: 'RshPrismTime',
})

// 每秒都会翻一次：动画要在 1 秒内转完，否则会一直叠在上一次的动画上
const props = withDefaults(defineProps<PrismClockProps>(), {
  format: 'HH:mm:ss',
  duration: 350,
  stagger: 15,
})

const now = useNow(() => props.value === undefined)
const text = computed(() =>
  formatPrismDate(props.value ?? now.value, props.format)
)
const textProps = computed(() => omitProps(props, ['format', 'value']))
</script>
