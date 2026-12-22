<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { api } from '@/api/observatory'
import { paintStar } from '@/lib/star'
import type { Showcase } from '@/types/observatory'

const props = defineProps<{ night: Showcase }>()

const END = 1.18
const SECONDS = 18
const CHART_H = 190
const BLEED = 70
const points = props.night.points
const first = points.at(0)?.min ?? 0
const last = points.at(-1)?.min ?? 1
const stillness = matchMedia('(prefers-reduced-motion: reduce)').matches

const progress = ref(stillness ? END : 0)
const playing = ref(false)
const width = ref(720)
const holder = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()

const now = computed(() => first + (last - first) * Math.min(1, progress.value))
const fitShare = computed(() => Math.max(0, Math.min(1, (progress.value - 1) / (END - 1.03))))
const taken = computed(() => points.filter((p) => p.min <= now.value + 1e-6))
const seenAt = computed(() => clock(points[current.value]?.ut ?? props.night.midUt))
const current = computed(() => Math.max(0, taken.value.length - 1))

const offset = (min: number) => props.night.aOverRs * Math.sin((2 * Math.PI * min) / 1440 / props.night.periodDays)
const geometry = computed(() => {
  const w = width.value
  const left = w < 480 ? 40 : 52
  const right = 14
  const lo = offset(first)
  const hi = offset(last)
  const r = (w - left - right) / (hi - lo)
  const cx = left - lo * r
  const top = w < 480 ? 18 : 26
  return { w, left, right, r, cx, cy: top + r, stageH: Math.round(2 * r + top + 22) }
})
const x = (min: number) => geometry.value.cx + geometry.value.r * offset(min)

const fluxLo = Math.min(...points.map((p) => p.flux)) - 0.002
const fluxHi = Math.max(...points.map((p) => p.flux)) + 0.002
const y = (flux: number) => 8 + ((fluxHi - flux) / (fluxHi - fluxLo)) * (CHART_H - 38)
const levels = [1.01, 1, 0.99, 0.98, 0.97, 0.96].filter((f) => f > fluxLo && f < fluxHi)

const clock = (ut: number, seconds = false) => new Date(ut * 1000).toISOString().slice(11, seconds ? 19 : 16)
const hours = computed(() => {
  const start = props.night.midUt + first * 60
  const end = props.night.midUt + last * 60
  const marks = []
  for (let h = Math.ceil(start / 3600) * 3600; h <= end; h += 3600) marks.push({ x: x((h - props.night.midUt) / 60), label: clock(h) })
  const lastMark = marks.at(-1)
  if (lastMark) lastMark.label += ' UT'
  return marks
})
const curve = computed(() =>
  points
    .slice(0, Math.max(2, Math.round(points.length * fitShare.value)))
    .map((p, i) => `${i ? 'L' : 'M'}${x(p.min).toFixed(1)} ${y(p.model).toFixed(1)}`)
    .join(''),
)

const depth = 1 - Math.min(...points.map((p) => p.model))
const distance = computed(() => Math.hypot(offset(now.value), props.night.impact))
const missSeconds = props.night.midUt - props.night.predictedUt
const story = computed(() => {
  if (fitShare.value > 0) {
    const side = missSeconds < 0 ? 'early' : 'late'
    return `Now I fit the curve and read off the middle: ${clock(props.night.midUt, true)}. The forecast said ${clock(props.night.predictedUt, true)}. That is ${Math.abs(missSeconds)} seconds ${side}, and my error bar is ${Math.round(props.night.ocErr * 60)} seconds, ${Math.abs(missSeconds) < props.night.ocErr * 60 ? 'so the planet is on time' : 'so the planet is off its forecast'}.`
  }
  if (distance.value > 1 + props.night.rprs) {
    return now.value < 0 ? 'Just the star. Each dot below is one 60-second photo, measured.' : 'The planet has moved off, and the light is back.'
  }
  if (distance.value > 1 - props.night.rprs) return now.value < 0 ? 'The planet reaches the edge of its star, and the light starts to drop.' : 'The planet is leaving, and the light climbs.'
  return `The whole planet is in front. About ${((1 - (points[current.value]?.model ?? 1)) * 100).toFixed(1)}% of the light is gone.`
})

const frameStyle = computed(() => {
  const { cols } = props.night.sprite
  const rows = Math.ceil(points.length / cols)
  const col = current.value % cols
  const row = Math.floor(current.value / cols)
  return {
    backgroundImage: `url(${api.showcaseImage(props.night)})`,
    backgroundSize: `${cols * 100}% ${rows * 100}%`,
    backgroundPosition: `${(col / (cols - 1)) * 100}% ${(row / (rows - 1)) * 100}%`,
  }
})

let star: HTMLCanvasElement | null = null
function draw() {
  const el = canvas.value
  if (!el) return
  const { w, r, cx, cy, stageH } = geometry.value
  const dpr = Math.min(2, devicePixelRatio || 1)
  const across = Math.round((w + 2 * BLEED) * dpr)
  const down = Math.round((stageH + 2 * BLEED) * dpr)
  if (el.width !== across || el.height !== down || !star) {
    el.width = across
    el.height = down
    star = paintStar(r * dpr)
  }
  const g = el.getContext('2d')
  if (!g) return
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, el.width, el.height)
  g.drawImage(star, (cx + BLEED) * dpr - star.width / 2, (cy + BLEED) * dpr - star.height / 2)
  g.setTransform(dpr, 0, 0, dpr, BLEED * dpr, BLEED * dpr)
  const px = x(now.value)
  const py = cy + props.night.impact * r
  const pr = props.night.rprs * r
  g.strokeStyle = 'rgba(255,217,138,0.35)'
  g.setLineDash([2, 5])
  g.beginPath()
  g.moveTo(px, py + pr + 4)
  g.lineTo(px, stageH)
  g.stroke()
  g.setLineDash([])
  g.beginPath()
  g.arc(px, py, pr, 0, 7)
  g.fillStyle = '#0a1222'
  g.fill()
  g.strokeStyle = 'rgba(150,180,220,0.45)'
  g.lineWidth = 1
  g.stroke()
}

let raf = 0
let before = 0
function tick(at: number) {
  const dt = Math.min(0.1, (at - before) / 1000)
  before = at
  progress.value = Math.min(END, progress.value + dt / SECONDS)
  if (progress.value >= END) playing.value = false
  if (playing.value) raf = requestAnimationFrame(tick)
}
function play() {
  if (progress.value >= END) progress.value = 0
  playing.value = true
  before = performance.now()
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
}
function pause() {
  playing.value = false
  cancelAnimationFrame(raf)
}
function scrub(e: Event) {
  pause()
  progress.value = Number((e.target as HTMLInputElement).value) / 1000
}

let sizes: ResizeObserver | null = null
onMounted(() => {
  sizes = new ResizeObserver((entries) => entries.forEach((e) => (width.value = Math.round(e.contentRect.width))))
  if (holder.value) sizes.observe(holder.value)
  draw()
  if (!stillness) play()
})
onBeforeUnmount(() => {
  sizes?.disconnect()
  cancelAnimationFrame(raf)
})
watch(geometry, () => (star = null))
watch([geometry, now], draw, { flush: 'post' })
</script>

<template>
  <div class="stage">
    <div ref="holder" class="sky">
      <div class="drawing" :style="{ height: `${geometry.stageH}px` }">
        <canvas ref="canvas" :style="{ inset: `${-BLEED}px`, width: `${geometry.w + 2 * BLEED}px`, height: `${geometry.stageH + 2 * BLEED}px` }" role="img" :aria-label="`${night.target} crossing its star, drawn to scale from the fit`" />
      </div>
      <svg :viewBox="`0 0 ${geometry.w} ${CHART_H}`" :width="geometry.w" :height="CHART_H" role="img" :aria-label="`Brightness of the star through the night: ${points.length} measurements, dipping by about ${(depth * 100).toFixed(1)} percent`">
        <g v-for="f in levels" :key="f">
          <line :x1="geometry.left" :x2="geometry.w - geometry.right" :y1="y(f)" :y2="y(f)" class="grid" />
          <text :x="geometry.left - 8" :y="y(f) + 5" text-anchor="end">{{ Math.round(f * 100) }}%</text>
        </g>
        <text v-for="h in hours" :key="h.label" :x="h.x" :y="CHART_H - 6" text-anchor="middle">{{ h.label }}</text>
        <path v-if="fitShare > 0" :d="curve" class="curve" />
        <circle v-for="(p, i) in taken" :key="p.ut" :cx="x(p.min)" :cy="y(p.flux)" :r="i === current && progress < 1 ? 5 : 2.8" :class="{ now: i === current && progress < 1 }" />
      </svg>
    </div>
    <div class="side">
      <figure>
        <div class="frame" :style="frameStyle"><i /></div>
        <figcaption>What the telescope saw at {{ seenAt }}. The ringed dot is the star. You can't see the dip by eye; it has to be measured.</figcaption>
      </figure>
      <p class="story">{{ story }}</p>
      <div class="controls">
        <button type="button" @click="playing ? pause() : play()">{{ playing ? 'pause' : progress >= END ? 'play again' : 'play' }}</button>
        <input type="range" min="0" :max="END * 1000" step="1" :value="progress * 1000" aria-label="time through the night" :aria-valuetext="`${seenAt} UT`" @input="scrub" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 270px;
  gap: 20px 44px;
  align-items: center;
}
.sky {
  min-width: 0;
}
.drawing {
  position: relative;
}
canvas {
  position: absolute;
  pointer-events: none;
}
.sky svg {
  position: relative;
}
text {
  font-family: var(--label);
  font-size: 14px;
  fill: var(--night-muted);
  font-variant-numeric: lining-nums tabular-nums;
}
.grid {
  stroke: var(--night-line);
}
circle {
  fill: #cfdcec;
}
circle.now {
  fill: var(--lamp);
}
.curve {
  fill: none;
  stroke: var(--lamp);
  stroke-width: 2.5;
}
figure {
  margin: 0;
}
.frame {
  position: relative;
  aspect-ratio: 1;
  image-rendering: pixelated;
  border: 1px solid var(--night-line);
  border-radius: 50%;
  overflow: hidden;
}
.frame i {
  position: absolute;
  inset: 41%;
  border: 1.5px solid var(--lamp);
  border-radius: 50%;
}
figcaption {
  font-family: var(--label);
  font-size: 15.5px;
  line-height: 1.4;
  color: var(--night-muted);
  margin-top: 12px;
}
.story {
  font-size: 20px;
  line-height: 1.38;
  margin: 18px 0;
  min-height: 8.4em;
}
.controls {
  display: flex;
  align-items: center;
  gap: 14px;
}
button {
  font: 500 17px var(--label);
  color: var(--night);
  background: var(--lamp);
  border: 0;
  border-radius: 99px;
  padding: 6px 16px;
  min-width: 104px;
  cursor: pointer;
}
input {
  flex: 1;
  min-width: 0;
  accent-color: var(--lamp);
}
@media (max-width: 820px) {
  .stage {
    grid-template-columns: minmax(0, 1fr);
  }
  .side {
    display: grid;
    grid-template-columns: 118px minmax(0, 1fr);
    gap: 14px 18px;
  }
  figure {
    display: contents;
  }
  .story {
    grid-column: 1 / -1;
    order: -2;
    margin: 0;
    min-height: 3em;
  }
  .controls {
    grid-column: 1 / -1;
    order: -1;
  }
  figcaption {
    margin: 0;
    align-self: center;
  }
}
@media (max-width: 560px) {
  .story {
    min-height: 7em;
  }
}
</style>
