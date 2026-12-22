<script setup lang="ts">
import { api } from '@/api/observatory'
import GoLink from '@/components/ui/GoLink.vue'

const targets = api.targets()
</script>

<template>
  <h1>Planets</h1>
  <p class="lede">Every planet I have tried to time. V is how bright its star is, and higher means fainter. The period is the length of its year.</p>
  <div class="tbl-scroll">
    <table class="ledger">
      <thead>
        <tr><th>target</th><th class="num">V</th><th class="num">period</th><th class="num">tried</th><th class="num">measured</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="t in targets" :key="t.slug">
          <td>{{ t.name }}</td>
          <td class="num">{{ t.vmag?.toFixed(1) ?? '—' }}</td>
          <td class="num">{{ t.periodDays != null ? `${t.periodDays.toFixed(5)} d` : '—' }}</td>
          <td class="num">{{ t.opened }}</td>
          <td class="num">{{ t.fitted }}</td>
          <td><GoLink :to="{ name: 'target', params: { slug: t.slug } }">open</GoLink></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
