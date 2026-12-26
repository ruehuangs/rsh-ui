<template>
  <prism-wall
    v-bind="wallProps"
    :rows="layout.rows"
    :columns="layout.columns"
    :pattern="layout.faces"
    role="img"
    :aria-label="layout.text"
  >
    <template v-if="$slots.fallback" #fallback>
      <slot name="fallback" />
    </template>
  </prism-wall>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { omitProps, prismTextOwnProps } from './prism-text'
import PrismWall from './prism-wall.vue'
import { layoutPrismText } from './text'

import type { PrismTextProps } from './prism-text'

defineOptions({
  name: 'RshPrismText',
})

const props = withDefaults(defineProps<PrismTextProps>(), {
  text: '',
  align: 'center',
  textFace: 1,
  backgroundFace: 0,
})

const wallProps = computed(() => omitProps(props, prismTextOwnProps))

const toCount = (n: number | undefined) =>
  n === undefined ? undefined : Math.max(1, Math.floor(n) || 1)

const layout = computed(() =>
  layoutPrismText(props.text, {
    rows: toCount(props.rows),
    columns: toCount(props.columns),
    font: props.font,
    align: props.align,
    textFace: props.textFace,
    backgroundFace: props.backgroundFace,
  })
)
</script>
