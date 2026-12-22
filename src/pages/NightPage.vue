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
import { percent, slugify, withBar } from '@/lib/format'
import type { FitRecord, Observation, TriageRecord } from '@/types/observatory'

// Which clock the residual is against, and, when the bar was rescaled to the night's own scatter, from what.
function ocCaption(r: Observation): string {
  const clock = r.ocMin?.clock ? `against ${r.ocMin.clock}${r.ocMin.verified ? ' (verified)' : ''}` : 'against the archive ephemeris'
  if (r.barScale && r.tmidErrRaw) {
    return `${clock}; bar is the fit's ${(r.tmidErrRaw * 1440).toFixed(1)} min x ${r.barScale.toFixed(2)}, scaled to this night's scatter`
  }
  return clock
}

const props = defineProps<{ id: string }>()

const row = computed(() => api.observation(props.id))
// The note leads the page, but it is prose and the page's content is the evidence.
// Row 57's note is ~600 words and filled the whole first screen, pushing every plot
// below the fold (2026-09-23). Show the first one or two sentences; the rest sits
// behind a native <details>, so nothing is hidden from anyone who wants it.
const ABBR = /\b(?:al|e\.g|i\.e|vs|approx|cf|fig|no)\.$/i
const note = computed(() => {
  const text = (row.value?.note ?? '').trim()
  if (text.length <= 420) return { lead: text, rest: '' }
  const re = /[.!?](?=\s+[A-Z0-9(])/g
  let cut = -1
  let sentences = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const end = m.index + 1
    if (ABBR.test(text.slice(0, end))) continue
    sentences += 1
    if (end >= 180 || sentences >= 2) { cut = end; break }
  }
  if (cut < 0 || cut > 480) {
    const sp = text.lastIndexOf(' ', 360)
    return { lead: text.slice(0, sp > 0 ? sp : 360) + ' \u2026', rest: text.slice(sp > 0 ? sp : 360).trim() }
  }
  return { lead: text.slice(0, cut), rest: text.slice(cut).trim() }
})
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
    <p class="lede"><VerdictTag :row="row" />&nbsp;&nbsp;{{ note.lead }}</p>
    <details v-if="note.rest" class="fullnote">
      <summary>full note</summary>
      <p>{{ note.rest }}</p>
    </details>

    <template v-if="triage">
    <h2>Triage evidence</h2>
    <PlotFrame>
      <CloudPlot :triage="triage" />
      <template #caption>
        Stars detected per frame through the night, transit window shaded.
        {{ cloudy ? 'A rejected night usually explains itself here.' : 'Steady star counts: the sky held.' }}
      </template>
    </PlotFrame>
    <PlotFrame>
      <FluxPlot :triage="triage" />
      <template #caption>The target's peak counts frame by frame, against the {{ triage.floor }}-count floor. Seed frame marked.</template>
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
    <h3>Verdict block · the tool's own words</h3>
    <VerdictClauses :triage="triage" />
    </template>
    <Aside v-else-if="state === 'loading'">Fetching the night's evidence.</Aside>
    <Aside v-else-if="state === 'failed'">The night's evidence could not be fetched just now. Reloading the page tries again.</Aside>
    <Aside v-else>
      The per-frame triage evidence for this night (stars per frame, the target's flux against the floor, the comparison box, the verdict clauses) is not yet published; the note above carries the verdict and its reasons.
    </Aside>

    <Aside v-if="triage && state === 'failed'">The fit for this night could not be fetched just now. Reloading the page tries again.</Aside>
    <template v-if="fit && row.ocMin && row.depth && row.scatterPct !== null">
      <h2>Fit</h2>
      <PlotFrame>
        <LightCurvePlot :fit="fit" :scatter-pct="row.scatterPct" />
        <template #caption>Detrended light curve with the fitted model. Grey points, one red model line.</template>
      </PlotFrame>
      <CardRow>
        <MiniCard title="mid-time O−C" :value="`${withBar(row.ocMin, 2, true)} min`" :sub="ocCaption(row)" />
        <MiniCard title="depth R²ₚ/R²★" :value="withBar(row.depth, 4)" :sub="`scatter ${percent(row.scatterPct)}`" />
        <MiniCard
          title="bar provenance"
          :value="fit.barProvenance"
          :tone="fit.barProvenance === 'posterior' ? 'green' : undefined"
          :sub="fit.barProvenance === 'posterior' ? 'post-run check: printed bar came from the posterior, not the replacing estimator' : fit.barProvenance === 'replaced' ? 'post-run check: printed bar came from the replacing estimator' : 'this fit predates the post-run bar check'"
        />
        <MiniCard title="QC / KTMF" :value="`${fit.qc} · ${fit.ktmf.toFixed(2)}`" sub="quality gate and KTMF score" />
      </CardRow>

      <h2>Pre-registration · predicted vs delivered</h2>
      <Scorecard :fit="fit" />
    </template>
    <template v-else-if="row.image">
        <h2>Fit</h2>
        <PlotFrame>
          <img :src="row.image ?? undefined" :alt="`Light curve of ${row.target}, ${row.obsDate}`" class="curve" />
          <template #caption>The reduction's light curve as produced. The fitted model, the bar check and the pre-registration scorecard will appear here when the fit records are published.</template>
        </PlotFrame>
        <CardRow v-if="row.ocMin && row.depth && row.scatterPct !== null">
          <MiniCard title="mid-time O−C" :value="`${withBar(row.ocMin, 2, true)} min`" :sub="ocCaption(row)" />
          <MiniCard title="depth R²ₚ/R²★" :value="withBar(row.depth, 4)" :sub="`scatter ${percent(row.scatterPct)}`" />
        </CardRow>
      </template>

      <template v-if="checks.length">
        <h2>Cross-check · same frames, other hands</h2>
        <CrossCheckTable :checks="checks" />
        <Aside>
          Reductions of the same frames, side by side. Names are not shown, and the letters label reductions within this night only; the point is the spread, not who produced it. One observer has asked to be excluded and is never looked at, so never appears.
        </Aside>
      </template>
  </template>
  <template v-else>
    <h1>Unknown night</h1>
    <p class="lede">No row in the ledger carries that id.</p>
  </template>
</template>

<style scoped>
.fullnote { margin: 0.6rem 0 1.6rem; }
.fullnote summary {
  cursor: pointer;
  font-family: var(--label);
  font-size: 0.8rem;
  color: var(--muted);
}
.fullnote summary:hover { color: var(--green); }
.fullnote p { margin-top: 0.6rem; }
.curve {
  width: 100%;
  height: auto;
  display: block;
}
</style>
