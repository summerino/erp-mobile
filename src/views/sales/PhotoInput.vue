<template>
  <div class="photo">
    <img v-if="model" :src="imageUrl(model)" alt="" class="photo__img" />
    <label class="btn btn--secondary btn--block" :class="{ 'btn--busy': busy }">
      <input type="file" accept="image/*" :capture="capture" class="photo__file" :disabled="busy" @change="pick" />
      {{ busy ? 'Mengunggah…' : model ? 'Ganti foto' : label }}
    </label>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { uploadPhoto, imageUrl } from '../../api.js'
import { notify } from '../../toast.js'

// v-model holds the stored server path ("upload/<folder>/<name>").
const model = defineModel({ type: String, default: '' })
const props = defineProps({ folder: { type: String, required: true }, label: { type: String, default: 'Ambil foto' }, capture: { type: String, default: 'environment' } })
const busy = ref(false)

async function pick(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  busy.value = true
  try {
    model.value = await uploadPhoto(file, props.folder)
  } catch (err) {
    notify(err.message || 'Foto gagal diunggah.', true)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.photo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
.photo__img { width: 100%; max-height: 240px; object-fit: cover; background: var(--rule); }
.photo__file { position: absolute; width: 1px; height: 1px; opacity: 0; }
.btn--busy { opacity: 0.6; }
</style>
