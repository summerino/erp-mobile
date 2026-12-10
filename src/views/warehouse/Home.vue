<template>
  <main class="page stack">
    <section class="card">
      <p class="label muted">Gudang {{ session.profile?.warehouseCode ?? '' }}</p>
      <p class="headline">{{ session.profile?.warehouseEmployeeName || session.username }}</p>
    </section>

    <div class="kpis">
      <RouterLink v-for="c in counts" :key="c.to" :to="c.to" class="kpi" style="color: inherit; text-decoration: none">
        <p class="label muted">{{ c.label }}</p>
        <p class="kpi__value">{{ c.n ?? '–' }}</p>
      </RouterLink>
    </div>

    <div class="list">
      <RouterLink to="/g/stok" class="item"><div class="item__main"><p class="item__code">Cek stok barang</p><p class="item__meta">Cari barang dan lihat stok</p></div></RouterLink>
      <RouterLink to="/g/absen" class="item">
        <div class="item__main"><p class="item__code">Absen</p><p class="item__meta">{{ attend }}</p></div>
      </RouterLink>
    </div>
    <p v-if="error" class="notice notice--error">{{ error }}</p>
  </main>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { api, rows } from '../../api.js'
import { session, saveSession } from '../../session.js'
import { time } from '../../format.js'

// Counts of documents still waiting for the warehouse. A failed count shows a dash, not a wrong zero.
const counts = reactive([
  { label: 'Terima', to: '/g/terima', n: null, url: '/mobile/purchaseordermobile' },
  { label: 'Kirim', to: '/g/kirim', n: null, url: '/mobile/deliveryplanmobile' },
  { label: 'Transfer', to: '/g/transfer', n: null, url: '/mobile/mobiletransferstock/header' }
])
const attend = ref('')
const error = ref('')

onMounted(() => {
  counts.forEach((c) => api.get(c.url).then((r) => (c.n = rows(r).length)).catch((e) => (error.value = e.message)))
  api.get('/mobile/attendance/current').then((r) => {
    attend.value = !r?.checkIn ? 'Belum masuk hari ini' : r.checkOut ? `Pulang ${time(r.checkOut)}` : `Masuk ${time(r.checkIn)}`
  }).catch(() => {})
  if (!session.profile) api.get('/mobile/warehouseprofile/profile').then((p) => saveSession({ profile: p })).catch(() => {})
})
</script>
