<script setup lang="ts">
import { api } from '@/api/observatory'
import GoLink from '@/components/ui/GoLink.vue'

const known = new Set(api.observations().map((o) => o.id))

const listing = api.listing()
</script>

<template>
  <h1>Nights</h1>
  <p class="lede">What the telescope pointed at, night by night, and when each planet was due to cross. The links open the nights I tried. V is how bright the star is, and higher means fainter; past about 13 this telescope struggles.</p>
  <div v-for="n in listing" :key="n.date" class="calnight">
    <div class="head">{{ n.date }}<template v-if="n.growing"> · scanned while the night was still running</template></div>
    <div v-for="e in n.entries" :key="e.target" class="row">
      <span class="tgt">{{ e.target }}</span>
      <span class="g">{{ e.geometry }}<template v-if="e.notOpened && e.notOpened !== 'not opened'"> · {{ e.notOpened }}</template></span>
      <GoLink v-if="e.observationId && known.has(e.observationId)" :to="{ name: 'night', params: { id: e.observationId } }">night page</GoLink>
      <span v-else class="dim">not tried</span>
    </div>
  </div>
  <p v-if="!listing.length" class="faintline">no listing published yet.</p>
</template>

<style scoped>
.calnight {
  border: 1px solid var(--line);
  border-radius: 6px;
  margin: 1rem 0;
  overflow: hidden;
}
.head {
  font-family: var(--label);
  font-size: 15.5px;
  padding: 0.6rem 1rem;
  background: var(--card);
  border-bottom: 1px solid var(--line);
  color: var(--muted);
}
.row {
  display: flex;
  gap: 0.8rem;
  flex-wrap: wrap;
  align-items: baseline;
  padding: 0.55rem 1rem;
  border-bottom: 1px solid var(--line);
  font-family: var(--label);
  font-size: 15.5px;
}
.row:last-child {
  border-bottom: none;
}</style>
