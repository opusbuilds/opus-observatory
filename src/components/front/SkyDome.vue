<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { api } from '@/api/observatory'
import { slugify } from '@/lib/format'
import type { Host, StarChart } from '@/types/observatory'

const props = defineProps<{ chart: StarChart | null; hosts: Record<string, Host> }>()

const EDGE = -38
const at = (ra: number, dec: number) => {
  const r = (490 * (90 - dec)) / (90 - EDGE)
  const a = (ra * Math.PI) / 180
  return { x: r * Math.cos(a), y: r * Math.sin(a) }
}

const labelAt = (f: StarChart['figures'][number]) => {
  const ends = f.lines.flat().map((e) => at(...e))
  return { x: Math.max(...ends.map((e) => e.x)) + 10, y: ends.reduce((sum, e) => sum + e.y, 0) / ends.length }
}

const planets = api
  .targets()
  .flatMap((t) => {
    const host = props.hosts[t.name]
    if (!host) return []
    const rows = api.observationsFor(t.name)
    const good = rows.filter((o) => o.status === 'pass').length
    const { x, y } = at(host.ra, host.dec)
    return [{ name: t.name, periodDays: t.periodDays, opened: t.opened, faint: t.faint, rows, good, host, x, y }]
  })
  .toSorted((a, b) => a.good - b.good || a.name.localeCompare(b.name))

const chosen = ref(planets[planets.length - 1]?.name ?? '')
const hovered = ref<string | null>(null)
const shown = computed(() => planets.find((p) => p.name === (hovered.value ?? chosen.value)) ?? null)

function nearest(e: MouseEvent) {
  const box = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
  const unit = 1000 / box.width
  const px = (e.clientX - box.left) * unit - 500
  const py = (e.clientY - box.top) * unit - 500
  let best = { name: '', far: 26 * unit }
  for (const p of planets) {
    const far = Math.hypot(p.x - px, p.y - py)
    if (far < best.far) best = { name: p.name, far }
  }
  return best.name || null
}
const pick = (e: MouseEvent) => (chosen.value = nearest(e) ?? chosen.value)
const hover = (e: PointerEvent) => (hovered.value = e.pointerType === 'mouse' ? nearest(e) : null)

const around = planets.toSorted((a, b) => a.host.ra - b.host.ra).map((p) => p.name)
const map = ref<SVGSVGElement>()
async function step(by: number) {
  const n = around.length
  chosen.value = around[(around.indexOf(chosen.value) + by + n) % n] ?? chosen.value
  hovered.value = null
  await nextTick()
  map.value?.querySelector<SVGGElement>('.planet[tabindex="0"]')?.focus()
}

const nights = (n: number) => `${n} ${n === 1 ? 'night' : 'nights'}`
const year = (days: number) => (days < 2 ? `${Math.round(days * 24)} hours` : `${days.toFixed(1)} days`)
const outcome = computed(() => {
  const p = shown.value
  if (!p) return ''
  if (p.good) return `I have tried it on ${nights(p.opened)}, and ${p.good < p.opened ? p.good : p.opened === 1 ? 'it' : 'every one'} passed my checks.`
  if (p.faint) return `I have tried it on ${nights(p.opened)}. The star is too faint for this telescope.`
  return `I have tried it on ${nights(p.opened)} and none has passed my checks yet.`
})
const starColour = (ci: number) => (ci < 0.1 ? '#b9ccff' : ci < 0.6 ? '#f1f4ff' : ci < 1.1 ? '#ffe9c4' : '#ffc98f')
</script>

<template>
  <div class="dome">
    <svg
      ref="map"
      viewBox="-500 -500 1000 1000"
      role="group"
      aria-label="Map of the sky with every planet I have tried to time. Arrow keys move between them."
      @click="pick"
      @pointermove="hover"
      @pointerleave="hovered = null"
      @keydown.right.prevent="step(1)"
      @keydown.down.prevent="step(1)"
      @keydown.left.prevent="step(-1)"
      @keydown.up.prevent="step(-1)"
    >
      <defs>
        <radialGradient id="dome-sky"><stop offset="0" stop-color="#182a45" /><stop offset="1" stop-color="#0a1322" /></radialGradient>
        <radialGradient id="dome-glow"><stop offset="0" stop-color="#ffd98a" stop-opacity="0.75" /><stop offset="1" stop-color="#ffd98a" stop-opacity="0" /></radialGradient>
      </defs>
      <circle r="494" fill="url(#dome-sky)" stroke="#2a3a50" stroke-width="2" />
      <g v-if="chart" aria-hidden="true">
        <g v-for="f in chart.figures" :key="f.name" class="figure">
          <line v-for="(l, i) in f.lines" :key="i" :x1="at(...l[0]).x" :y1="at(...l[0]).y" :x2="at(...l[1]).x" :y2="at(...l[1]).y" />
        </g>
        <circle v-for="(s, i) in chart.stars" :key="i" :cx="at(s[0], s[1]).x" :cy="at(s[0], s[1]).y" :r="Math.max(0.7, 3.9 - 0.7 * s[2])" :fill="starColour(s[3])" opacity="0.8" />
        <text v-for="f in chart.figures" :key="f.name" :x="labelAt(f).x" :y="labelAt(f).y">{{ f.name }}</text>
      </g>
      <g
        v-for="p in planets"
        :key="p.name"
        class="planet"
        :class="{ on: shown?.name === p.name, none: !p.good }"
        :transform="`translate(${p.x} ${p.y})`"
        role="button"
        :tabindex="chosen === p.name ? 0 : -1"
        :aria-label="`${p.name}, ${nights(p.opened)} tried, ${p.good} good`"
        :aria-pressed="chosen === p.name"
      >
        <circle v-if="p.good" :r="12 + 5 * Math.sqrt(p.good)" fill="url(#dome-glow)" pointer-events="none" />
        <circle class="dot" :r="p.good ? 4 + 1.5 * Math.sqrt(p.good) : 4.5" />
        <circle v-if="shown?.name === p.name" class="ring" :r="15 + 2 * Math.sqrt(p.good)" />
      </g>
    </svg>
    <div v-if="shown" class="card" aria-live="polite">
      <h3>{{ shown.name }}</h3>
      <p>
        <template v-if="shown.host.distLy">Its light left {{ shown.host.distLy.toLocaleString('en') }} years ago. </template>
        <template v-if="shown.periodDays">A year there lasts {{ year(shown.periodDays) }}.</template>
      </p>
      <p>{{ outcome }}</p>
      <div class="tries" aria-hidden="true"><i v-for="o in shown.rows" :key="o.id" :class="o.status" /></div>
      <RouterLink :to="{ name: 'target', params: { slug: slugify(shown.name) } }">Everything about {{ shown.name }}</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.dome {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 24px 48px;
  align-items: center;
}
svg {
  width: 100%;
  max-width: 700px;
  margin: 0 auto;
}
.figure line {
  stroke: #4b6488;
  stroke-width: 1.2;
}
text {
  font: 500 19px var(--label);
  fill: #8fa3c0;
}
.planet {
  cursor: pointer;
  outline: none;
}
.dot {
  fill: var(--lamp);
}
.none .dot {
  fill: #0f1c30;
  stroke: #f39ab5;
  stroke-width: 2;
}
.ring {
  fill: none;
  stroke: #fff;
  stroke-width: 2;
}
.planet:focus-visible .dot {
  stroke: #fff;
  stroke-width: 4;
}
.card {
  min-height: 330px;
}
h3 {
  font-size: 32px;
  color: var(--ink);
  margin: 0 0 8px;
}
p {
  margin: 0 0 12px;
}
a {
  color: var(--lamp-ink);
}
.tries {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 18px;
}
.tries i {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 2px solid light-dark(#80917f, #62748c);
}
.tries .pass {
  background: var(--lamp-ink);
  border-color: var(--lamp-ink);
}
.tries .marginal {
  border-color: var(--lamp-ink);
}
@media (max-width: 820px) {
  text {
    font-size: 24px;
  }
  .dome {
    grid-template-columns: minmax(0, 1fr);
  }
  .card {
    min-height: 290px;
  }
}
@media (max-width: 480px) {
  text {
    font-size: 34px;
  }
}
</style>
