<template>
  <div class="controls">
    <label>
      列数 {{ columns }}
      <input v-model.number="columns" type="range" min="7" max="47" />
    </label>
    <label>
      行数 {{ rows }}
      <input v-model.number="rows" type="range" min="5" max="23" />
    </label>
    <label>
      对齐
      <select v-model="align">
        <option value="left">left</option>
        <option value="center">center</option>
        <option value="right">right</option>
      </select>
    </label>
  </div>
  <div class="controls">
    <input
      v-model="text"
      class="input"
      :maxlength="capacity"
      placeholder="输入文字"
    />
    <span class="count">{{ text.length }} / {{ capacity }}</span>
  </div>
  <rsh-prism-text
    :text="text"
    :rows="rows"
    :columns="columns"
    :align="align"
    :text-face="2"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { getPrismTextCapacity } from 'rsh-ui'

import type { PrismTextAlign } from 'rsh-ui'

const columns = ref(31)
const rows = ref(11)
const align = ref<PrismTextAlign>('center')
const text = ref('HELLO PRISM')

// 按最宽的字形算，输入多少都放得下
const capacity = computed(() => getPrismTextCapacity(rows.value, columns.value))
// 墙变小时，超出的部分截掉
watch(capacity, (max) => {
  if (text.value.length > max) text.value = text.value.slice(0, max)
})
</script>

<style scoped>
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 20px;
  margin-bottom: 16px;
  font-size: 13px;
}
.controls label {
  display: flex;
  align-items: center;
  gap: 6px;
}
.input {
  flex: 1;
  min-width: 0;
  padding: 4px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 4px;
}
.count {
  color: var(--vp-c-text-2);
}
</style>
