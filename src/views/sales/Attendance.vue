<template>
  <main class="page stack">
    <Loading v-if="cur === undefined" />
    <template v-else>
      <section class="card s-sum">
        <div><span class="muted">Masuk</span><span class="title">{{ cur?.checkIn ? time(cur.checkIn) : '–' }}</span></div>
        <div><span class="muted">Pulang</span><span class="title">{{ cur?.checkOut ? time(cur.checkOut) : '–' }}</span></div>
      </section>

      <section v-if="type" class="card stack">
        <h2 class="label muted">{{ type === 'in' ? 'Absen masuk' : 'Absen pulang' }}</h2>
        <PhotoInput v-model="image" folder="attendance" capture="user" label="Ambil swafoto *" />
        <label class="field"><span>Catatan</span><input v-model.trim="note" class="input" maxlength="250" /></label>
      </section>
      <p v-else class="notice">Absensi hari ini sudah lengkap.</p>
    </template>

    <div class="section"><h2 class="label muted">Bulan ini</h2></div>
    <div v-if="month.length" class="list">
      <div v-for="a in month" :key="a.id" class="item">
        <div class="item__main">
          <p class="item__code">{{ date(a.date) }}</p>
          <p class="item__meta">{{ time(a.checkIn) }} – {{ a.checkOut ? time(a.checkOut) : 'belum pulang' }}</p>
        </div>
        <span class="item__end small">{{ a.totalHours != null ? `${num(a.totalHours)} jam` : '' }}</span>
      </div>
    </div>
    <p v-else class="empty">Belum ada absensi bulan ini.</p>

    <div v-if="type" class="s-dock s-dock--edge">
      <button class="btn btn--lg btn--block" type="button" :disabled="busy || !image" @click="save">
        {{ busy ? 'Menyimpan…' : !image ? 'Ambil swafoto dulu' : type === 'in' ? 'Absen masuk sekarang' : 'Absen pulang sekarang' }}
      </button>
    </div>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import PhotoInput from './PhotoInput.vue'
import { api, rows, ensureSaved, stamp, currentPosition } from '../../api.js'
import { date, time, num } from '../../format.js'
import { notify } from '../../toast.js'
import { thisMonth } from './sales.js'

const cur = ref(undefined)
const month = ref([])
const image = ref('')
const note = ref('')
const busy = ref(false)
const type = computed(() => (!cur.value?.checkIn ? 'in' : !cur.value.checkOut ? 'out' : ''))

async function load() {
  const [c, m] = await Promise.all([
    api.get('/mobile/attendance/current').catch(() => null),
    api.get('/mobile/attendance', { date: thisMonth(), sorts: [{ field: 'Date', direction: 'desc' }] }).then(rows).catch(() => [])
  ])
  cur.value = c
  month.value = m
}
onMounted(load)

async function save() {
  busy.value = true
  try {
    const { lat, lng } = await currentPosition()
    const r = ensureSaved(await api.post('/mobile/attendance/add', { type: type.value, clockTime: stamp(), latitude: lat, longitude: lng, image: image.value, note: note.value || null }))
    notify(r.message || 'Absensi tersimpan.')
    image.value = ''
    note.value = ''
    await load()
  } catch (e) {
    notify(e.message, true)
  } finally {
    busy.value = false
  }
}
</script>
