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
  name: 'RshPrismDate',
})

const props = withDefaults(defineProps<PrismClockProps>(), {
  format: 'YYYY-MM-DD',
})

const now = useNow(() => props.value === undefined)
const text = computed(() =>
  formatPrismDate(props.value ?? now.value, props.format)
)
const textProps = computed(() => omitProps(props, ['format', 'value']))
</script>
