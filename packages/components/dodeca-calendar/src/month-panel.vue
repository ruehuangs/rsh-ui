<template>
  <div
    ref="panelRef"
    :class="ns.e('panel')"
    tabindex="-1"
    @keydown.esc.stop="emit('close')"
  >
    <div :class="ns.e('header')">
      <span :class="ns.e('title')">{{ title }}</span>
      <div :class="ns.e('actions')">
        <RshButtonGroup size="small">
          <RshButton @click="emit('navigate', -1)">上个月</RshButton>
          <RshButton @click="emit('today')">今天</RshButton>
          <RshButton @click="emit('navigate', 1)">下个月</RshButton>
        </RshButtonGroup>
        <RshButton size="small" @click="emit('close')">返回</RshButton>
      </div>
    </div>
    <!-- 不用 table：宿主页面（如 VitePress 的 .vp-doc）常有全局表格样式 -->
    <div :class="ns.e('body')" role="grid" :aria-label="title">
      <div :class="[ns.e('row'), ns.e('weekdays')]" role="row">
        <div
          v-for="name in weekdays"
          :key="name"
          :class="ns.e('weekday')"
          role="columnheader"
        >
          {{ name }}
        </div>
      </div>
      <div
        v-for="(week, w) in weeks"
        :key="w"
        :class="[ns.e('row'), ns.e('week')]"
        role="row"
      >
        <div
          v-for="cell in week"
          :key="cell.day"
          :class="cellKls(cell)"
          role="gridcell"
          :aria-selected="isSameDay(cell.date, selected)"
          @click="emit('pick', cell.date)"
        >
          <slot
            name="date-cell"
            :date="cell.date"
            :data="{
              type: cell.type,
              isSelected: isSameDay(cell.date, selected),
              day: cell.day,
            }"
          >
            <span :class="ns.e('number')">{{ cell.date.getDate() }}</span>
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, useTemplateRef } from 'vue'
import { useNamespace } from '@rsh-ui/hooks'
import { RshButton, RshButtonGroup } from '@rsh-ui/components/button'
import { getMonthCells, getWeekdayNames, isSameDay } from './calendar'

import type { DodecaCell } from './calendar'

defineOptions({
  name: 'RshDodecaMonthPanel',
})

const props = defineProps<{
  year: number
  /** 1 ~ 12 */
  month: number
  selected?: Date
  firstDayOfWeek: number
  today: Date
}>()

const emit = defineEmits<{
  pick: [date: Date]
  navigate: [offset: number]
  today: []
  close: []
}>()

const ns = useNamespace('dodeca-calendar')
const panelRef = useTemplateRef<HTMLDivElement>('panelRef')

const title = computed(() => `${props.year} 年 ${props.month} 月`)
const weekdays = computed(() => getWeekdayNames(props.firstDayOfWeek))
const weeks = computed(() =>
  getMonthCells(props.year, props.month - 1, props.firstDayOfWeek)
)

const cellKls = (cell: DodecaCell) => {
  const day = cell.date.getDay()
  return [
    ns.e('cell'),
    ns.em('cell', cell.type),
    ns.is('selected', isSameDay(cell.date, props.selected)),
    ns.is('today', isSameDay(cell.date, props.today)),
    ns.is('weekend', day === 0 || day === 6),
  ]
}

defineExpose({
  /** 让面板获得焦点，Esc 可以关闭 */
  focus: () => panelRef.value?.focus(),
})
</script>
