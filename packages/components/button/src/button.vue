<template>
  <component
    :is="tag"
    ref="_ref"
    v-bind="_props"
    :class="buttonKls"
    @click="handleClick"
  >
    <span v-if="loading" :class="ns.e('loading')" />
    <span v-if="$slots.default" :class="ns.e('text')">
      <slot />
    </span>
  </component>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useNamespace } from '@rsh-ui/hooks'
import { buttonEmits } from './button'
import { useButton } from './use-button'

import type { ButtonProps } from './button'

defineOptions({
  name: 'RshButton',
})

const props = withDefaults(defineProps<ButtonProps>(), {
  type: '',
  nativeType: 'button',
  tag: 'button',
})
const emit = defineEmits(buttonEmits)

const ns = useNamespace('button')
const { _ref, _size, _type, _disabled, _props, handleClick } = useButton(
  props,
  emit
)

const buttonKls = computed(() => [
  ns.b(),
  ns.m(_type.value),
  ns.m(_size.value),
  ns.is('disabled', _disabled.value),
  ns.is('loading', props.loading),
  ns.is('plain', props.plain),
  ns.is('round', props.round),
  ns.is('circle', props.circle),
])

defineExpose({
  /** @description button html element */
  ref: _ref,
  /** @description button size */
  size: _size,
  /** @description button type */
  type: _type,
  /** @description button disabled */
  disabled: _disabled,
})
</script>
