<template>
  <div class="demo-row">
    <rsh-button>Default</rsh-button>
    <rsh-button type="primary">Primary</rsh-button>
    <rsh-button type="success">Success</rsh-button>
    <rsh-button type="info">Info</rsh-button>
    <rsh-button type="warning">Warning</rsh-button>
    <rsh-button type="danger">Danger</rsh-button>
  </div>
  <div class="demo-row">
    <rsh-button plain>Plain</rsh-button>
    <rsh-button type="primary" plain>Primary</rsh-button>
    <rsh-button type="success" plain>Success</rsh-button>
    <rsh-button type="info" plain>Info</rsh-button>
    <rsh-button type="warning" plain>Warning</rsh-button>
    <rsh-button type="danger" plain>Danger</rsh-button>
  </div>
  <div class="demo-row">
    <rsh-button round>Round</rsh-button>
    <rsh-button type="primary" round>Primary</rsh-button>
    <rsh-button type="success" round>Success</rsh-button>
  </div>
</template>

<style scoped>
.demo-row + .demo-row {
  margin-top: 16px;
}
</style>
