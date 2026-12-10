<template>
  <div class="sig">
    <canvas ref="cv" width="720" height="240" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @pointerleave="up" />
    <p v-if="!model" class="sig__hint small muted">Tanda tangan di sini</p>
    <button v-if="model" type="button" class="btn btn--text sig__clear" @click="clear">Hapus</button>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'

// v-model is the PNG as raw base64 (no "data:image/png;base64," prefix); '' while empty.
const model = defineModel({ type: String, default: '' })
const cv = ref(null)
let ctx
let drawing = false

onMounted(() => {
  ctx = cv.value.getContext('2d')
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#15201b'
})

const at = (e) => {
  const r = cv.value.getBoundingClientRect()
  return [((e.clientX - r.left) / r.width) * cv.value.width, ((e.clientY - r.top) / r.height) * cv.value.height]
}
function down(e) {
  drawing = true
  cv.value.setPointerCapture(e.pointerId)
  const [x, y] = at(e)
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + 0.1, y) // a tap leaves a dot
  ctx.stroke()
}
function move(e) {
  if (!drawing) return
  const [x, y] = at(e)
  ctx.lineTo(x, y)
  ctx.stroke()
}
function up() {
  if (!drawing) return
  drawing = false
  model.value = cv.value.toDataURL('image/png').split(',')[1]
}
function clear() {
  ctx.clearRect(0, 0, cv.value.width, cv.value.height)
  model.value = ''
}
</script>

<style scoped>
.sig { position: relative; border: 1px solid var(--rule-strong); background: var(--surface); }
canvas { display: block; width: 100%; aspect-ratio: 3 / 1; touch-action: none; }
.sig__hint { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
.sig__clear { position: absolute; top: 0; right: 0; }
</style>
