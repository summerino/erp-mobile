<template>
  <main class="page stack">
    <nav v-for="g in groups" :key="g.label" class="stack">
      <h2 class="label muted section">{{ g.label }}</h2>
      <div class="list">
        <RouterLink v-for="a in g.items" :key="a.to" :to="a.to" class="item">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path :d="a.icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" /></svg>
          <div class="item__main">
            <p class="item__code">{{ a.label }}</p>
            <p class="item__meta">{{ a.meta }}</p>
          </div>
          <span class="muted" aria-hidden="true">›</span>
        </RouterLink>
      </div>
    </nav>
  </main>
</template>

<script setup>
import { icons } from '../../icons.js'

const groups = [
  { label: 'Harian', items: [
    { to: '/s/absen', label: 'Absensi', meta: 'Absen masuk dan pulang dengan swafoto', icon: icons.clock },
    { to: '/s/biaya', label: 'Biaya', meta: 'Bensin, parkir, makan, dengan foto nota', icon: icons.receipt },
    { to: '/s/stok', label: 'Permintaan stok', meta: 'Minta barang dari gudang', icon: icons.box }
  ] },
  { label: 'Pelanggan', items: [
    { to: '/s/pelanggan', label: 'Daftar pelanggan', meta: 'Cari dan kunjungi di luar rute', icon: icons.list },
    { to: '/s/pelanggan/baru', label: 'Pelanggan baru', meta: 'Daftarkan toko baru', icon: icons.user }
  ] },
  { label: 'Laporan', items: [
    { to: '/s/pendapatan', label: 'Pendapatan bersih', meta: 'Tagihan dikurangi biaya per hari', icon: icons.wallet }
  ] }
]
</script>
