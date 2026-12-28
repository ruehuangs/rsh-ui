<template>
  <div class="dodeca-demo">
    <rsh-button :disabled="busy" @click="toggle">
      {{ folded ? '展开' : '折叠' }}
    </rsh-button>
    <rsh-dodeca-calendar :year="2027" :folded="folded" @finish="busy = false" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const folded = ref(true)
const busy = ref(false)

const toggle = () => {
  busy.value = true
  folded.value = !folded.value
}
</script>

<style scoped>
.dodeca-demo {
  max-width: 420px;
  margin: 0 auto;
}
</style>
