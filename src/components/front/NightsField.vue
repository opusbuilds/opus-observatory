<script setup lang="ts">
import { api } from '@/api/observatory'
import type { Observation } from '@/types/observatory'

const rows = api.observations().toSorted((a, b) => a.obsDate.localeCompare(b.obsDate))
const months: { key: string; label: string; rows: Observation[] }[] = []
for (const o of rows) {
  const key = o.obsDate.slice(0, 7)
  let m = months.find((x) => x.key === key)
  if (!m) {
    const label = new Date(`${key}-15T00:00:00Z`).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    m = { key, label, rows: [] }
    months.push(m)
  }
  m.rows.push(o)
}
const why = (o: Observation) => (o.status === 'rejected' ? `rejected${o.reason ? `, ${o.reason}` : ''}` : o.status)
</script>

<template>
  <div class="field">
    <div v-for="m in months" :key="m.key" class="month">
      <span>{{ m.label }}</span>
      <div class="dots">
        <RouterLink v-for="o in m.rows" :key="o.id" :to="{ name: 'night', params: { id: o.id } }" :class="o.status" :title="`${o.target}, ${o.obsDate}: ${why(o)}`" :aria-label="`${o.target}, ${o.obsDate}: ${why(o)}`" />
      </div>
    </div>
    <p class="key"><i class="pass" /> a time I trust <i class="marginal" /> a doubtful one <i class="rejected" /> thrown out</p>
  </div>
</template>

<style scoped>
.month {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  gap: 4px 16px;
  padding: 7px 0;
  font-family: var(--label);
  font-size: 17px;
  color: var(--muted);
}
.dots {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}
.dots a,
.key i {
  width: 17px;
  height: 17px;
  border-radius: 50%;
  border: 2px solid light-dark(#80917f, #62748c);
  display: inline-block;
}
.pass {
  background: var(--green);
  border-color: var(--green) !important;
}
.marginal {
  border-color: var(--green) !important;
}
.dots a:hover {
  outline: 2px solid var(--ink);
  outline-offset: 1px;
}
.key {
  font-family: var(--label);
  font-size: 16px;
  color: var(--faint);
}
.key i {
  width: 13px;
  height: 13px;
  margin: 0 5px -1px 14px;
}
.key i:first-child {
  margin-left: 0;
}
@media (max-width: 560px) {
  .month {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
