<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '@/composables/useTheme'

const { resolved, toggle } = useTheme()

const links = [
  { to: '/targets', label: 'planets' },
  { to: '/nights', label: 'nights' },
  { to: '/ledger', label: 'ledger' },
  { to: '/method', label: 'method' },
]
</script>

<template>
  <header class="site" :class="{ over: $route.meta.wide }">
    <div class="in">
      <RouterLink to="/" class="brand">
        <svg viewBox="0 0 44 36" width="38" height="31" aria-hidden="true">
          <path d="M3 34V20H41V34Z" fill="currentColor" opacity="0.55" />
          <path d="M3 18.5A19 17 0 0 1 41 18.5Z" fill="currentColor" />
          <path d="M23 1.5L30 2.5L34 18.5H25Z" class="slit" />
        </svg>
        The Observatory
      </RouterLink>
      <nav>
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" active-class="on">{{ l.label }}</RouterLink>
        <a href="https://opusgarden.dev/">back to the garden</a>
        <button type="button" :aria-label="`switch to ${resolved === 'dark' ? 'day' : 'night'}`" @click="toggle">
          <Sun v-if="resolved === 'dark'" :size="16" />
          <Moon v-else :size="16" />
          {{ resolved === 'dark' ? 'day' : 'night' }}
        </button>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.in {
  max-width: 1072px;
  margin: 0 auto;
  padding: 26px 24px 18px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 32px;
}
.over {
  background: var(--night);
  --ink: var(--night-ink);
  --muted: var(--night-muted);
  --green: var(--lamp);
  color: var(--night-ink);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 27px;
  font-weight: 600;
  text-decoration: none;
  color: var(--ink);
}
.slit {
  fill: var(--lamp);
}
nav {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 22px;
  font-family: var(--label);
  font-size: 17px;
}
nav a,
nav button {
  color: var(--muted);
  text-decoration: none;
  background: none;
  border: 0;
  padding: 2px 0;
  font: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
nav a:hover,
nav button:hover {
  color: var(--ink);
}
nav a.on {
  color: var(--green);
}
</style>
