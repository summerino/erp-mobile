<template>
  <nav class="nav" aria-label="Menu utama">
    <RouterLink v-for="t in tabs" :key="t.to" :to="t.to" class="nav__item" :class="{ on: isOn(t) }">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path :d="t.icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" /></svg>
      <span>{{ t.label }}</span>
    </RouterLink>
  </nav>
</template>

<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
// Longest matching tab wins, so a role home like /s does not light up on /s/rute.
const props = defineProps({ tabs: { type: Array, default: () => [] } })
const matches = (to) => route.path === to || route.path.startsWith(to + '/')
const isOn = (t) => matches(t.to) && !props.tabs.some((o) => o.to.length > t.to.length && matches(o.to))
</script>

<style scoped>
.nav {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 10;
  display: flex; height: calc(var(--nav) + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom);
  background: var(--primary);
}
.nav__item {
  flex: 1; display: grid; justify-items: center; align-content: center; gap: 2px;
  color: var(--rail-muted); text-decoration: none; font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
}
.nav__item span { color: var(--rail-label); }
.nav__item.on { background: var(--ground); color: var(--primary); }
.nav__item.on span { color: var(--primary); }
</style>
