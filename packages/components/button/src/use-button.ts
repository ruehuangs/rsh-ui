import { computed, inject, ref } from 'vue'
import { buttonGroupContextKey } from './constants'

import type { SetupContext } from 'vue'
import type { ButtonEmits, ButtonProps } from './button'

export const useButton = (
  props: ButtonProps,
  emit: SetupContext<ButtonEmits>['emit']
) => {
  const buttonGroupContext = inject(buttonGroupContextKey, undefined)

  const _ref = ref<HTMLButtonElement>()
  const _size = computed(() => buttonGroupContext?.size || props.size || '')
  const _type = computed(() => props.type || buttonGroupContext?.type || '')
  const _disabled = computed(() => props.disabled || props.loading)

  const _props = computed(() => {
    if (props.tag === 'button') {
      return {
        ariaDisabled: _disabled.value,
        disabled: _disabled.value,
        type: props.nativeType,
      }
    }
    return {}
  })

  const handleClick = (evt: MouseEvent) => {
    if (_disabled.value) {
      evt.stopPropagation()
      return
    }
    emit('click', evt)
  }

  return {
    _ref,
    _size,
    _type,
    _disabled,
    _props,
    handleClick,
  }
}
