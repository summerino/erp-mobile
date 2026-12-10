<template>
  <div class="loading" role="status">
    <LarasMark :size="40" tuning />
    <span class="small muted">{{ text }}</span>
  </div>
</template>

<script setup>
import LarasMark from './LarasMark.vue'
defineProps({ text: { type: String, default: 'Memuat…' } })
</script>

<style scoped>
.loading { display: grid; justify-items: center; gap: 12px; padding: 40px 16px; }
</style>
