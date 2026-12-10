<template>
  <div v-if="banner" class="demo">{{ banner }}</div>
  <TopBar v-if="!route.meta.bare" :title="route.meta.title" :code="route.meta.code" :back="!!route.meta.back" />
  <RouterView />
  <BottomNav v-if="!route.meta.bare && !route.meta.back && tabs.length" :tabs="tabs" />
  <div v-if="toast.text" class="toast" :class="{ 'toast--error': toast.error }" role="status">{{ toast.text }}</div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import TopBar from './components/TopBar.vue'
import BottomNav from './components/BottomNav.vue'
import { toast } from './toast.js'
import { session } from './session.js'
import { tabsFor } from './router.js'

const route = useRoute()
const tabs = computed(() => tabsFor(session.role))
const banner = import.meta.env.VITE_DEMO_BANNER
</script>

<style scoped>
.demo { padding: 4px 16px; background: var(--wait-tint); color: var(--wait-ink); font-size: 12px; font-weight: 600; text-align: center; }
</style>
