<template>
  <div class="toolbar">
    <rsh-button
      v-for="(_, name) in presets"
      :key="name"
      :type="view === name ? 'primary' : 'default'"
      @click="view = name"
    >
      {{ name }}
    </rsh-button>
  </div>
  <rsh-prism-wall
    class="wall"
    :rows="8"
    :columns="12"
    :pattern="diamond"
    :camera-position="presets[view]"
    :camera-target="[0, 0, 0]"
    :fov="40"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'

import type { PrismWallVector } from 'rsh-ui'

// 墙面中心为原点，x 向右、y 向上，墙面朝 +z；undefined 为正对墙面自动取景
const presets: Record<string, PrismWallVector | undefined> = {
  自动: undefined,
  左侧: [-12, 1, 10],
  俯视: [0, 12, 10],
  近景: [3, -1, 6],
}
const view = ref('左侧')

const diamond = (row: number, col: number) => {
  const d = Math.abs(col - 5.5) / 5 + Math.abs(row - 3.5) / 3.6
  if (d > 1) return 0
  return d > 0.6 ? 2 : 1
}
</script>

<style scoped>
.toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
/* 设定了高度时不再按墙面比例撑开 */
.wall {
  height: 320px;
}
</style>
