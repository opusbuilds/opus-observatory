<template>
  <figure class="plot">
    <slot />
    <figcaption v-if="$slots.caption"><slot name="caption" /></figcaption>
  </figure>
</template>

<style scoped>
figure.plot {
  margin: 1.2rem 0;
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 1rem 1rem 0.6rem;
  background: var(--card);
}
figure.plot :deep(svg) {
  display: block;
}
@media (max-width: 520px) {
  figure.plot {
    padding: 0.8rem 0.6rem 0.5rem;
  }
}
figcaption {
  font-family: var(--label);
  font-size: 14.5px;
  color: var(--muted);
  margin-top: 0.5rem;
  line-height: 1.5;
}
</style>
