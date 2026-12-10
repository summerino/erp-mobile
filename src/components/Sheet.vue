<template>
  <Teleport to="body">
    <div v-if="open" class="scrim" @click.self="$emit('close')">
      <section class="sheet stack" role="dialog" aria-modal="true" :aria-label="title">
        <div class="between">
          <h2 class="title">{{ title }}</h2>
          <button class="btn btn--text" type="button" @click="$emit('close')">Tutup</button>
        </div>
        <slot />
      </section>
    </div>
  </Teleport>
</template>

<script setup>
defineProps({ open: Boolean, title: { type: String, default: '' } })
defineEmits(['close'])
</script>
