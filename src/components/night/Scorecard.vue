<script setup lang="ts">
import type { FitRecord } from '@/types/observatory'

defineProps<{ fit: FitRecord; registered: NonNullable<FitRecord['preRegistration']> }>()
</script>

<template>
  <div v-if="fit.scorecard.length" class="tbl-scroll">
    <table class="ledger">
      <thead>
        <tr><th>line</th><th>predicted</th><th>delivered</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="s in fit.scorecard" :key="s.line">
          <td>{{ s.line }}</td>
          <td class="dim">{{ s.predicted }}</td>
          <td :class="s.hit ? 'hit' : 'miss'">{{ s.delivered }}</td>
          <td :class="s.hit ? 'hit' : 'miss'">{{ s.hit ? '●' : '○' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <p class="hash">
    pre-registration commit <code>{{ registered.commit }}</code>
    · committed {{ registered.committedAt }} · fit started {{ registered.fitStartedAt }} · the order is checkable: the commit predates the fit.
  </p>
  <details v-if="registered.text" class="prereg"><summary>the pre-registration as committed</summary><pre>{{ registered.text }}</pre></details>
</template>

<style scoped>
.hit {
  color: var(--green);
}
.miss {
  color: var(--faint);
}
.hash {
  font-family: var(--label);
  font-size: 15px;
  color: var(--muted);
  margin-top: 0.7rem;
}
.hash a {
  color: var(--green);
}
</style>
