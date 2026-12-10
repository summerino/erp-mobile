<template>
  <header class="top">
    <button v-if="back" class="top__back" type="button" aria-label="Kembali" @click="goBack">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" /></svg>
    </button>
    <LarasMark v-else :size="32" />
    <span v-if="code" class="top__code" aria-hidden="true">{{ code }}</span>
    <h1 class="top__title ellipsis">{{ title }}</h1>
    <slot />
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router'
import LarasMark from './LarasMark.vue'
defineProps({ title: String, code: String, back: Boolean })
const router = useRouter()
const goBack = () => (history.state?.back ? router.back() : router.replace('/'))
</script>

<style scoped>
.top {
  position: sticky; top: 0; z-index: 10; height: var(--top);
  display: flex; align-items: center; gap: 12px; padding: 0 16px;
  padding-top: env(safe-area-inset-top); box-sizing: content-box;
  background: var(--surface); border-bottom: 2px solid var(--primary);
}
.top__back { display: grid; place-items: center; width: 40px; height: 40px; margin-left: -8px; border: 0; background: none; color: var(--primary); cursor: pointer; }
.top__code {
  display: grid; place-items: center; width: 32px; height: 32px; flex: none;
  background: var(--primary); color: var(--surface); font-size: 11px; font-weight: 800; letter-spacing: 0.04em;
}
.top__title { flex: 1; font-size: 17px; font-weight: 800; }
</style>
