<template>
  <div class="toolbar">
    <rsh-button
      v-for="(_, name) in patterns"
      :key="name"
      :type="current === name ? 'primary' : 'default'"
      @click="current = name"
    >
      {{ name }}
    </rsh-button>
  </div>
  <rsh-prism-wall :pattern="patterns[current]" @finish="finished++" />
  <p class="tip">finish 触发 {{ finished }} 次</p>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import type { PrismWallPattern } from 'rsh-ui'

const patterns: Record<string, PrismWallPattern> = {
  // 字符串数组
  smile: [
    '......2222......',
    '....22....22....',
    '...2........2...',
    '..2..2....2..2..',
    '..2..2....2..2..',
    '.2............2.',
    '.2.11......11.2.',
    '.2..2......2..2.',
    '..2..222222..2..',
    '...2........2...',
    '....22....22....',
    '......2222......',
  ],
  // 数字矩阵：比墙小时居中
  arrow: [
    [0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0],
    [0, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
  ],
  // 函数：按 (row, col) 逐格计算
  rings: (row, col) =>
    [1, 0, 2, 0][Math.floor(Math.hypot(col - 7.5, row - 5.5) / 1.45) % 4],
  stripes: (row, col) => Math.floor((row + col) / 2) % 3,
  blank: [],
}

const current = ref('smile')
const finished = ref(0)
</script>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}
.tip {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
</style>
