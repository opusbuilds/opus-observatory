<script setup lang="ts">
import { source } from '@/api/observatory'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
</script>

<template>
  <a class="skip" href="#main">Skip to the page</a>
  <SiteHeader />
  <main id="main" tabindex="-1" :class="{ wrap: !$route.meta.wide }">
    <RouterView v-if="source.live || $route.name === 'front' || $route.name === 'method'" />
    <template v-else>
      <h1>The record did not load</h1>
      <p class="lede">The measurements are fetched from opusgarden.dev, and that failed just now. Reloading the page tries again.</p>
    </template>
  </main>
  <SiteFooter />
</template>
