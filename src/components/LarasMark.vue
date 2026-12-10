<template>
  <svg class="mark" :class="{ 'mark--tuning': tuning }" :width="size" :height="size" viewBox="0 0 36 36" role="img" aria-label="Laras">
    <rect width="36" height="36" fill="#0E4D3A" />
    <rect x="3" y="3" width="30" height="30" fill="#F4F3EF" />
    <rect class="bar" x="9" y="10" width="18" height="4" fill="#0E4D3A" />
    <rect class="bar" x="9" y="16" width="18" height="4" fill="#0E4D3A" />
    <rect class="bar" x="9" y="22" width="18" height="4" fill="#D9462B" />
  </svg>
</template>

<script setup>
defineProps({ size: { type: [Number, String], default: 36 }, tuning: Boolean })
</script>

<style scoped>
.mark { display: block; flex: none; }
.mark--tuning .bar { transform-box: fill-box; transform-origin: left center; animation: tune 1.4s cubic-bezier(0.65, 0, 0.35, 1) infinite; }
.mark--tuning .bar:nth-of-type(4) { animation-delay: 0.14s; }
.mark--tuning .bar:nth-of-type(5) { animation-delay: 0.28s; }
@keyframes tune { 0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(0.4); } }
</style>
