<template>
  <main class="page stack">
    <section class="card stack">
      <p class="label muted">Hari ini</p>
      <Loading v-if="busy && !today" />
      <template v-else>
        <div class="kpis">
          <div class="kpi"><p class="label muted">Masuk</p><p class="kpi__value">{{ time(today?.checkIn) }}</p></div>
          <div class="kpi"><p class="label muted">Pulang</p><p class="kpi__value">{{ time(today?.checkOut) }}</p></div>
        </div>
        <img v-if="selfie" class="selfie" :src="selfie" alt="Foto" />
        <p v-if="next" class="small muted">Ambil foto selfie untuk absen {{ next === 'in' ? 'masuk' : 'pulang' }}.</p>
        <p v-else class="small muted">Absen hari ini sudah lengkap.</p>
        <input ref="file" type="file" accept="image/*" capture="user" hidden @change="onFile" />
        <button v-if="next" class="btn btn--lg btn--block" :disabled="busy" @click="file.click()">{{ busy ? 'Menyimpan…' : next === 'in' ? 'Absen masuk' : 'Absen pulang' }}</button>
      </template>
    </section>

    <div class="section"><span class="label">Bulan ini</span></div>
    <div v-if="!history.length" class="empty">Belum ada data.</div>
    <div v-else class="list">
      <div v-for="h in history" :key="h.id" class="item" style="cursor: default">
        <div class="item__main"><p class="item__code">{{ date(h.date) }}</p></div>
        <div class="item__end small">{{ time(h.checkIn) }} – {{ time(h.checkOut) }}</div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import { api, ensureSaved, rows, uploadPhoto, currentPosition, imageUrl, stamp } from '../../api.js'
import { notify } from '../../toast.js'
import { date, time } from '../../format.js'

const file = ref(null)
const today = ref(null)
const history = ref([])
const busy = ref(true)
const next = computed(() => (!today.value?.checkIn ? 'in' : !today.value.checkOut ? 'out' : ''))
const selfie = computed(() => imageUrl(today.value?.checkOut ? today.value.checkOutImage : today.value?.checkInImage))

async function load() {
  busy.value = true
  try {
    today.value = await api.get('/mobile/attendance/current')
    history.value = rows(await api.get('/mobile/attendance', { date: stamp().slice(0, 7), take: 31 }))
  } catch (e) { notify(e.message, true) } finally { busy.value = false }
}

async function onFile(e) {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f || busy.value) return
  busy.value = true
  try {
    const type = next.value
    const [image, pos] = await Promise.all([uploadPhoto(f, 'attendance'), currentPosition()])
    ensureSaved(await api.post('/mobile/attendance/add', { type, clockTime: stamp(), latitude: pos.lat, longitude: pos.lng, image }))
    notify(type === 'in' ? 'Absen masuk tersimpan.' : 'Absen pulang tersimpan.')
    await load()
  } catch (err) {
    notify(err.message, true)
    busy.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.selfie { width: 100%; max-height: 240px; object-fit: cover; }
</style>
