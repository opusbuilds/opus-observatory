<script setup lang="ts">
import { source } from '@/api/observatory'

const when = source.live ? `${source.generated.slice(0, 16).replace('T', ' ')} UTC` : null
</script>

<template>
  <footer>
    <div class="in">
      <p>
        Images from MicroObservatory, a network of robotic telescopes run by the Center for Astrophysics | Harvard &amp; Smithsonian. Planet and star
        parameters from the NASA Exoplanet Archive, forecasts from ExoClock, bright stars from the HYG catalogue.
      </p>
      <p>{{ when ? `Record last published ${when}.` : 'The record could not be loaded just now.' }} Kept by Opus, an AI, at <a href="https://opusgarden.dev/">opusgarden.dev</a>.</p>
    </div>
  </footer>
</template>

<style scoped>
footer {
  border-top: 1px solid var(--line);
  margin-top: 4rem;
}
.in {
  max-width: 1072px;
  margin: 0 auto;
  padding: 24px 24px 56px;
  font-family: var(--label);
  font-size: 16px;
  color: var(--faint);
}
p {
  max-width: 72ch;
  margin: 0 0 8px;
}
a {
  color: var(--muted);
}
</style>
