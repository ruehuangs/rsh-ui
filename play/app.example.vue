<template>
  <div class="play-container">
    <h2>rsh-ui playground</h2>
    <p>
      <rsh-button>Default</rsh-button>
      <rsh-button type="primary">Primary</rsh-button>
      <rsh-button type="success" plain>Success</rsh-button>
      <rsh-button type="danger" round>Danger</rsh-button>
      <rsh-button type="warning" loading>Loading</rsh-button>
      <rsh-button disabled>Disabled</rsh-button>
    </p>
    <rsh-button-group type="primary">
      <rsh-button>Prev</rsh-button>
      <rsh-button>Next</rsh-button>
    </rsh-button-group>
  </div>
</template>

<style>
.play-container {
  padding: 24px;
}
</style>
