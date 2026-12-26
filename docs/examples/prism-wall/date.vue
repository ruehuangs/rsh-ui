<template>
  <div class="toolbar">
    <label>
      格式
      <select v-model="format">
        <option v-for="f in formats" :key="f" :value="f">{{ f }}</option>
      </select>
    </label>
  </div>
  <rsh-prism-date :format="format" />
  <rsh-prism-date
    class="fixed"
    :value="new Date(2027, 0, 1)"
    format="[NEW YEAR] YYYY"
    :colors="['#101418', '#f5c542', '#e2483d']"
    edge-color="#000000"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'

const formats = ['YYYY-MM-DD', 'YYYY/MM/DD', 'DD.MM.YY', 'MM-DD']
const format = ref(formats[0])
</script>

<style scoped>
.toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 13px;
}
.toolbar label {
  display: flex;
  align-items: center;
  gap: 6px;
}
.fixed {
  margin-top: 16px;
}
</style>
