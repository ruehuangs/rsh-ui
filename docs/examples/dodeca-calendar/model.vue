<template>
  <div class="dodeca-demo">
    <p class="state">
      选中：{{ value ? value.toLocaleDateString() : '无' }} · 月份：{{
        month ?? '全貌'
      }}
    </p>
    <div class="toolbar">
      <rsh-button size="small" @click="month = 1">一月</rsh-button>
      <rsh-button size="small" @click="month = 6">六月</rsh-button>
      <rsh-button size="small" @click="month = null">全貌</rsh-button>
    </div>
    <rsh-dodeca-calendar
      v-model="value"
      v-model:year="year"
      v-model:month="month"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const value = ref<Date>(new Date(2027, 2, 4))
const year = ref(2027)
const month = ref<number | null>(null)
</script>

<style scoped>
.dodeca-demo {
  max-width: 420px;
  margin: 0 auto;
}
.state {
  margin: 0 0 8px;
  font-size: 14px;
}
.toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
</style>
