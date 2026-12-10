<template>
  <div class="stepper">
    <button type="button" aria-label="Kurangi" @click="set(model - step)">−</button>
    <input type="number" inputmode="decimal" :value="model" :min="min" @change="set(Number($event.target.value))" aria-label="Jumlah" />
    <button type="button" aria-label="Tambah" @click="set(model + step)">+</button>
  </div>
</template>

<script setup>
const model = defineModel({ type: Number, default: 0 })
const props = defineProps({ min: { type: Number, default: 0 }, max: { type: Number, default: Infinity }, step: { type: Number, default: 1 } })
const set = (v) => (model.value = Math.min(props.max, Math.max(props.min, Number.isFinite(v) ? v : props.min)))
</script>
