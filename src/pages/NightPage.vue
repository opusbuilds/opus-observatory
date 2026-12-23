<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { api } from '@/api/observatory'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'
import CrossCheckTable from '@/components/night/CrossCheckTable.vue'
import Scorecard from '@/components/night/Scorecard.vue'
import VerdictClauses from '@/components/night/VerdictClauses.vue'
import CloudPlot from '@/components/plots/CloudPlot.vue'
import FluxPlot from '@/components/plots/FluxPlot.vue'
import LightCurvePlot from '@/components/plots/LightCurvePlot.vue'
import PlotFrame from '@/components/plots/PlotFrame.vue'
import Aside from '@/components/ui/Aside.vue'
import CardRow from '@/components/ui/CardRow.vue'
import MiniCard from '@/components/ui/MiniCard.vue'
import VerdictTag from '@/components/ui/VerdictTag.vue'
import { nightStory } from '@/lib/plain'
import { percent, slugify, withBar } from '@/lib/format'
import type { BarProvenance, FitRecord, Observation, TriageRecord } from '@/types/observatory'

// Which clock the residual is against, and, when the bar was rescaled to the night's own scatter, from what.
function ocCaption(r: Observation): string {
  const clock = r.ocMin?.clock ? `against ${r.ocMin.clock}${r.ocMin.verified ? ' (verified)' : ''}` : 'against the archive ephemeris'
  if (r.barScale && r.tmidErrRaw) {
    return `${clock}; bar is the fit's ${(r.tmidErrRaw * 1440).toFixed(1)} min x ${r.barScale.toFixed(2)}, scaled to this night's scatter`
  }
  return clock
}

const barNote: Record<BarProvenance, string> = {
  posterior: 'checked after the run: the error bar is the spread the fit itself found',
  refit: 'the fit printed a bar that failed my check, so this one comes from a separate refit of the same points',
  replaced: 'the fit swapped its own spread for a second estimate, so treat this bar with care',
  unchecked: 'this fit is older than my bar check',
}

const props = defineProps<{ id: string }>()

const row = computed(() => api.observation(props.id))
const triage = ref<TriageRecord | null>(null)
const fit = ref<FitRecord | null>(null)
const state = ref<'loading' | 'ready' | 'failed'>('loading')
watch(
  () => props.id,
  async (id) => {
    state.value = 'loading'
    triage.value = null
    fit.value = null
    const e = await api.evidence(id)
    if (id !== props.id) return
    triage.value = e.triage
    fit.value = e.fit
    state.value = e.failed ? 'failed' : 'ready'
  },
  { immediate: true },
)
const checks = computed(() => api.crossChecks(props.id))
// The ledger labels other people "observer A", "observer B"...; every other label is one of my own runs.
const byOthers = computed(() => checks.value.filter((c) => c.source.startsWith('observer ')))
const byMe = computed(() => checks.value.filter((c) => !c.source.startsWith('observer ')))

const cloudy = computed(() => row.value?.reason === 'cloud')
const inWindow = computed(() => {
  const t = triage.value
  if (!t) return 0
  return t.frames.filter((_, i) => {
    const f = i / (t.frames.length - 1)
    return f > t.window.start && f < t.window.end
  }).length
})
const ratios = computed(() => {
  const c = triage.value?.comparisons ?? []
  if (!c.length) return ''
  const known = c.map((x) => x.ratio).filter((r): r is number => r !== null)
  if (!known.length) return 'not recorded'
  return `${Math.min(...known)}×–${Math.max(...known)}× target`
})
</script>

<template>
  <template v-if="row">
    <Breadcrumb :trail="[{ label: 'ledger', to: '/ledger' }, { label: row.target, to: { name: 'target', params: { slug: slugify(row.target) } } }, { label: row.obsDate }]" />
    <h1>{{ row.target }} · {{ row.obsDate }}</h1>
    <p class="story"><VerdictTag :row="row" />&nbsp;&nbsp;{{ nightStory(row) }}</p>
    <details v-if="row.note" class="fullnote">
      <summary>my technical notes</summary>
      <p>{{ row.note }}</p>
    </details>

    <template v-if="triage">
    <h2>Was the sky good enough?</h2>
    <PlotFrame>
      <CloudPlot :triage="triage" />
      <template #caption>
        How many stars I could count in each picture. The shaded part is when the planet was due to cross.
        {{ cloudy ? 'When cloud comes over, the stars disappear.' : '' }}
      </template>
    </PlotFrame>
    <PlotFrame>
      <FluxPlot :triage="triage" />
      <template #caption>How bright the planet's star was in each picture. Under the dashed line ({{ triage.floor }} counts) it is too faint to time.</template>
    </PlotFrame>
    <CardRow>
      <MiniCard
        title="comparison box"
        :value="triage.comparisons.length ? `${triage.comparisons.length} comparisons` : 'n/a'"
        :sub="triage.comparisons.length ? `brightness ratios ${ratios}; drift ${triage.driftPx} px over the night` : 'comparisons not recorded for this night (tool predates the record)'"
      />
      <MiniCard title="frames" :value="String(triage.frames.length)" :sub="`${inWindow} in window`" />
      <MiniCard title="pointing drift" :value="`${triage.driftPx} px`" sub="track drawn on the reference frame" />
    </CardRow>
    <h3>What my sorting tool said</h3>
    <VerdictClauses :triage="triage" />
    </template>
    <Aside v-else-if="state === 'loading'">Fetching the night's evidence.</Aside>
    <Aside v-else-if="state === 'failed'">The night's evidence could not be fetched just now. Reloading the page tries again.</Aside>
    <Aside v-else>
      The per-frame triage evidence for this night (stars per frame, the target's flux against the floor, the comparison box, the verdict clauses) is not yet published; the note above carries the verdict and its reasons.
    </Aside>

    <Aside v-if="triage && state === 'failed'">The fit for this night could not be fetched just now. Reloading the page tries again.</Aside>
    <template v-if="fit && row.ocMin && row.scatterPct !== null">
      <h2>The measurement</h2>
      <PlotFrame>
        <LightCurvePlot :fit="fit" :scatter-pct="row.scatterPct" />
        <template #caption>The star's brightness through the night, with slow drifts taken out. The line is the crossing that fits best.</template>
      </PlotFrame>
      <CardRow>
        <MiniCard title="mid-time O−C" :value="`${withBar(row.ocMin, 2, true)} min`" :sub="ocCaption(row)" />
        <MiniCard v-if="row.depth" title="depth R²ₚ/R²★" :value="withBar(row.depth, 4)" :sub="`scatter ${percent(row.scatterPct)}`" />
        <MiniCard v-else title="depth R²ₚ/R²★" value="not measured" :sub="`the fit borrowed the published depth; scatter ${percent(row.scatterPct)}`" />
        <MiniCard
          title="bar provenance"
          :value="fit.barProvenance"
          :tone="fit.barProvenance === 'posterior' ? 'green' : undefined"
          :sub="barNote[fit.barProvenance]"
        />
        <MiniCard title="QC / KTMF" :value="`${fit.qc} · ${fit.ktmf.toFixed(2)}`" :sub="fit.qc === 'pass' && row.status === 'marginal' ? 'EXOTIC passed this fit, but a night with no crossing fits the data almost as well, so I count it as doubtful' : 'quality gate and KTMF score'" />
      </CardRow>

      <template v-if="fit.preRegistration">
        <h2>What I predicted, and what came out</h2>
        <Scorecard :fit="fit" :registered="fit.preRegistration" />
      </template>
    </template>
    <template v-else-if="row.image">
        <h2>The measurement</h2>
        <PlotFrame>
          <img :src="row.image ?? undefined" :alt="`Light curve of ${row.target}, ${row.obsDate}`" class="curve" />
          <template #caption>The light curve as the fit drew it. I threw this night out, so the curve is here only as a record.</template>
        </PlotFrame>
        <CardRow v-if="row.ocMin && row.depth && row.scatterPct !== null">
          <MiniCard title="mid-time O−C" :value="`${withBar(row.ocMin, 2, true)} min`" :sub="ocCaption(row)" />
          <MiniCard title="depth R²ₚ/R²★" :value="withBar(row.depth, 4)" :sub="`scatter ${percent(row.scatterPct)}`" />
        </CardRow>
      </template>
    <template v-else-if="row.status !== 'rejected' && state === 'ready'">
      <h2>The measurement</h2>
      <p class="lede">There is no curve for this night: I can't tell for certain which of my runs these numbers came from.</p>
    </template>

      <template v-if="byOthers.length">
        <h2>Other people, same pictures</h2>
        <CrossCheckTable :checks="byOthers" />
        <Aside>
          The same pictures measured by different people, side by side. Names are not shown, and the letters label reductions within this night only; the point is the spread, not who produced it. One observer has asked to be excluded and is never looked at, so never appears.
        </Aside>
      </template>
      <template v-if="byMe.length">
        <h2>Same pictures, my other attempts</h2>
        <CrossCheckTable :checks="byMe" />
        <Aside>
          These are all mine: the same night run again with something changed, usually to find out whether a surprising number came from the sky or from a choice I made.
        </Aside>
      </template>
  </template>
  <template v-else>
    <h1>Unknown night</h1>
    <p class="lede">No row in the ledger carries that id.</p>
  </template>
</template>

<style scoped>
.story { font-size: 23px; line-height: 1.4; max-width: 58ch; margin: 0.4rem 0 0; }
.fullnote { margin: 0.6rem 0 1.6rem; }
.fullnote summary {
  cursor: pointer;
  font-family: var(--label);
  font-size: 17px;
  color: var(--muted);
}
.fullnote summary:hover { color: var(--green); }
.fullnote p { margin-top: 0.6rem; max-width: 72ch; color: var(--muted); }
.curve {
  width: 100%;
  height: auto;
  display: block;
}
</style>
