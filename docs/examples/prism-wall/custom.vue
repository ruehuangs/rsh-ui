<template>
  <div class="controls">
    <label>
      列数 {{ columns }}
      <input v-model.number="columns" type="range" min="4" max="40" />
    </label>
    <label>
      行数 {{ rows }}
      <input v-model.number="rows" type="range" min="2" max="20" />
    </label>
    <label v-for="(_, i) in colors" :key="i">
      面 {{ i }}
      <input v-model="colors[i]" type="color" />
    </label>
    <label>
      圆角
      <input v-model="edgeColor" type="color" />
    </label>
  </div>
  <rsh-prism-wall
    :columns="columns"
    :rows="rows"
    :colors="colors"
    :edge-color="edgeColor"
    :pattern="checker"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'

const columns = ref(24)
const rows = ref(8)
const colors = ref<[string, string, string]>(['#ffffff', '#f5a524', '#17c964'])
const edgeColor = ref('#3f3f46')

// 三色对角棋盘，墙变大变小都铺满
const checker = (row: number, col: number) => (row + col) % 3
</script>

<style scoped>
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin-bottom: 16px;
  font-size: 13px;
}
.controls label {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
