<template>
  <div class="list">
    <button v-for="d in docs" :key="d.code + (d.pill || '')" class="item" type="button" @click="$emit('open', d)">
      <div class="item__main">
        <p class="item__code">{{ d.code }}</p>
        <p class="item__meta">{{ d.title }}<template v-if="d.meta"> · {{ d.meta }}</template></p>
      </div>
      <span v-if="d.pill" class="pill" :class="d.pillClass">{{ d.pill }}</span>
    </button>
  </div>
</template>

<script setup>
defineProps({ docs: { type: Array, required: true } })
defineEmits(['open'])
</script>
