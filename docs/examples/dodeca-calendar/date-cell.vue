<template>
  <div class="dodeca-demo">
    <rsh-dodeca-calendar :year="2027" :month="3" :first-day-of-week="7">
      <template #date-cell="{ data }">
        <p :class="['cell', { 'is-picked': data.isSelected }]">
          {{ data.day.split('-').slice(1).join('-') }}
          {{ data.isSelected ? '✔' : '' }}
        </p>
      </template>
    </rsh-dodeca-calendar>
  </div>
</template>

<style scoped>
.dodeca-demo {
  max-width: 420px;
  margin: 0 auto;
}
.cell {
  margin: 0;
  font-size: 12px;
}
.is-picked {
  color: var(--rsh-color-primary);
}
</style>
