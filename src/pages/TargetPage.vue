<script setup lang="ts">
import { computed } from 'vue'
import { api } from '@/api/observatory'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'
import OcPlot from '@/components/plots/OcPlot.vue'
import PlotFrame from '@/components/plots/PlotFrame.vue'
import PlotLegend from '@/components/plots/PlotLegend.vue'
import TargetRows from '@/components/target/TargetRows.vue'
import Aside from '@/components/ui/Aside.vue'
import KeyValue from '@/components/ui/KeyValue.vue'
import type { Ephemeris } from '@/types/observatory'

const props = defineProps<{ slug: string }>()

const target = computed(() => api.target(props.slug))
const rows = computed(() => (target.value ? api.observationsFor(target.value.name) : []))
const oc = computed(() => (target.value ? api.ocSeries(target.value.name) : null))

const ephemeris = (e: Ephemeris | null) =>
  e && e.t0 !== null && e.period !== null ? `T0 ${e.t0.toFixed(4)} BJD, P ${e.period.toFixed(7)} d · ${e.source}, fetched ${e.fetched ?? 'n/a'}` : 'not checked against ExoClock yet'

const legend = [
  { label: 'my measurements', kind: 'dot', color: 'var(--ink)' },
  { label: 'other people, same pictures', kind: 'hollow', color: 'var(--muted)' },
  { label: 'forecast', kind: 'line', color: 'var(--green)' },
  { label: 'older archive forecast', kind: 'line', color: 'var(--red)' },
] as const
</script>

<template>
  <template v-if="target">
    <Breadcrumb :trail="[{ label: 'planets', to: '/targets' }, { label: target.name }]" />
    <h1>{{ target.name }}</h1>
    <p class="lede">
      <template v-if="target.periodDays">A year there lasts {{ target.periodDays.toFixed(2) }} days. </template>I have tried it on {{ target.opened }} {{ target.opened === 1 ? 'night' : 'nights' }} and got a measurement from {{ target.fitted }}.
      <template v-if="target.note"> {{ target.note }}</template>
    </p>
    <Aside v-if="target.faint">
      {{ api.faintSentence() }} {{ target.floorNights }} of {{ target.opened }} nights rejected on the 200-count floor (V {{ target.vmag }} against the floor at this instrument's scale).
    </Aside>

    <h2>Early or late?</h2>
    <template v-if="oc">
      <PlotFrame>
        <OcPlot :series="oc" />
        <template #caption>
          Each point is one night: how many minutes the crossing came after (+) or before (-) the forecast, which is the green line at zero. Left to right counts orbits. Filled points are mine; hollow ones are other people measuring the same pictures, set to one side so they can be seen. The dashed red line is the older forecast from the NASA archive, where a better one exists.
        </template>
      </PlotFrame>
      <PlotLegend :items="[...legend]" />
      <Aside>
        The upright line through a point is its error bar. If it reaches the green line, the planet was on time as far as I can tell.
      </Aside>
    </template>
    <PlotFrame v-else>
      <p class="faintline empty">No measurement of this planet yet. The plot appears with the first one.</p>
    </PlotFrame>

    <h2>Where the forecasts come from</h2>
    <KeyValue
      :items="[
        { k: 'archive', v: ephemeris(target.archive) },
        { k: 'exoclock', v: ephemeris(target.exoclock) },
        { k: 'derived', v: target.derived },
      ]"
    />

    <h2>Every night</h2>
    <TargetRows :rows="rows" />
  </template>
  <template v-else>
    <h1>Unknown target</h1>
    <p class="lede">No planet by that name has been opened.</p>
  </template>
</template>

<style scoped>
.empty {
  margin: 1rem 0;
  text-align: center;
}
</style>
