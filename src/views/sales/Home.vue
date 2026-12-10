<template>
  <main class="page stack">
    <div class="between">
      <div class="grow">
        <p class="label muted">{{ today }}</p>
        <h2 class="headline ellipsis">{{ greeting }}, {{ firstName }}</h2>
      </div>
    </div>

    <RouterLink to="/s/absen" class="card attend">
      <div class="grow">
        <p class="label muted">Absensi hari ini</p>
        <p class="title">{{ attText }}</p>
      </div>
      <span class="btn">{{ !att ? 'Absen masuk' : !att.checkOut ? 'Absen pulang' : 'Lihat' }}</span>
    </RouterLink>

    <div class="kpis">
      <div class="kpi">
        <p class="label muted">Penjualan bulan ini</p>
        <p class="kpi__value"><small>Rp</small>{{ monthTotal == null ? '–' : num(Math.round(monthTotal)) }}</p>
      </div>
      <div class="kpi">
        <p class="label muted">Kunjungan hari ini</p>
        <p class="kpi__value">{{ route ? `${done}/${route.planned.length}` : '–' }}</p>
      </div>
    </div>

    <Loading v-if="!route && !failed" />
    <p v-else-if="failed" class="notice notice--error">{{ failed }}</p>
    <template v-else>
      <div class="section"><h3 class="label muted">Kunjungan berikutnya</h3><RouterLink to="/s/rute" class="small">Semua rute</RouterLink></div>
      <RouterLink v-if="next" :to="visitLink(next)" class="card next">
        <p class="item__code">{{ next.customerName }}</p>
        <p class="item__meta">{{ next.custCode }} · {{ next.address || next.areaName1 || 'Alamat belum ada' }}</p>
        <span class="btn btn--lg btn--block">Mulai kunjungan</span>
      </RouterLink>
      <p v-else class="empty">{{ route.planned.length ? 'Semua kunjungan terjadwal sudah selesai.' : 'Tidak ada rute terjadwal hari ini.' }}</p>
    </template>

    <div class="section"><h3 class="label muted">Pintasan</h3></div>
    <nav class="list">
      <RouterLink v-for="a in shortcuts" :key="a.to" :to="a.to" class="item">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path :d="a.icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" /></svg>
        <span class="item__main title">{{ a.label }}</span>
        <span class="muted" aria-hidden="true">›</span>
      </RouterLink>
    </nav>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import { api } from '../../api.js'
import { session } from '../../session.js'
import { num, time } from '../../format.js'
import { icons } from '../../icons.js'
import { getProfile, getTodayRoute } from './sales.js'

const route = ref(null)
const failed = ref('')
const att = ref(undefined)
const monthTotal = ref(null)

const now = new Date()
const today = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)
const greeting = now.getHours() < 11 ? 'Selamat pagi' : now.getHours() < 15 ? 'Selamat siang' : now.getHours() < 18 ? 'Selamat sore' : 'Selamat malam'
const firstName = computed(() => (session.profile?.salesName || session.username || '').split(/[\s@]/)[0])

const attText = computed(() =>
  att.value === undefined ? 'Memuat…' : !att.value ? 'Belum absen masuk' : !att.value.checkOut ? `Masuk ${time(att.value.checkIn)}` : `Masuk ${time(att.value.checkIn)} · Pulang ${time(att.value.checkOut)}`
)
const done = computed(() => route.value?.planned.filter((c) => c.log).length ?? 0)
const next = computed(() => route.value?.planned.find((c) => !c.log))
const visitLink = (c) => ({ path: `/s/kunjungan/${encodeURIComponent(c.custCode)}`, query: { vo: c.code } })

const shortcuts = [
  { to: '/s/pelanggan', label: 'Kunjungan di luar rute', icon: icons.route },
  { to: '/s/pelanggan/baru', label: 'Daftarkan pelanggan baru', icon: icons.user },
  { to: '/s/biaya/baru', label: 'Catat biaya', icon: icons.receipt },
  { to: '/s/stok/baru', label: 'Minta stok', icon: icons.box }
]

onMounted(() => {
  getProfile().catch(() => {})
  getTodayRoute().then((r) => (route.value = r), (e) => (failed.value = e.message))
  api.get('/mobile/attendance/current').then((r) => (att.value = r), () => (att.value = null))
  api.get('/mobile/visitinformation', { year: now.getFullYear(), month: now.getMonth() + 1 }).then((r) => (monthTotal.value = r?.total ?? 0), () => {})
})
</script>

<style scoped>
.attend { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; }
.next { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; text-decoration: none; color: inherit; }
.next .btn { margin-top: 12px; }
</style>
