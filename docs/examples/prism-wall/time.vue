<template>
  <rsh-prism-time />
  <rsh-prism-time
    class="small"
    format="hh:mm A"
    :colors="['#0f172a', '#38bdf8', '#f472b6']"
    edge-color="#020617"
  />
</template>

<style scoped>
.small {
  max-width: 420px;
  margin-top: 16px;
}
</style>
