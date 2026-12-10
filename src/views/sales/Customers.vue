<template>
  <main class="page">
    <div class="search">
      <input v-model="q" class="input" type="search" placeholder="Cari kode, nama, alamat" aria-label="Cari pelanggan" />
    </div>
    <p class="small muted pick">Pilih pelanggan untuk kunjungan di luar rute.</p>
    <Loading v-if="busy && !list.length" />
    <div v-else-if="list.length" class="list">
      <RouterLink v-for="c in list" :key="c.code" :to="`/s/kunjungan/${encodeURIComponent(c.code)}`" class="item">
        <div class="item__main">
          <p class="item__code">{{ c.name }}</p>
          <p class="item__meta">{{ c.code }} · {{ c.address1 || c.areaName1 || '–' }}</p>
        </div>
        <span v-if="c.code.includes('-')" class="pill pill--wait">Baru</span>
      </RouterLink>
    </div>
    <p v-else class="empty">{{ q ? 'Pelanggan tidak ditemukan.' : 'Belum ada pelanggan.' }}</p>
    <div class="s-dock s-dock--edge">
      <RouterLink to="/s/pelanggan/baru" class="btn btn--lg btn--block">Daftarkan pelanggan baru</RouterLink>
    </div>
  </main>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import Loading from '../../components/Loading.vue'
import { api, rows } from '../../api.js'
import { notify } from '../../toast.js'

const q = ref('')
const list = ref([])
const busy = ref(false)
let timer, seq = 0

async function load() {
  const mine = ++seq
  busy.value = true
  try {
    const r = rows(await api.get('/mobile/customer/mobile', { search: q.value.trim(), take: 50, sorts: [{ field: 'Name', direction: 'asc' }] }))
    if (mine === seq) list.value = r.filter((c) => c.isActive !== false)
  } catch (e) {
    notify(e.message, true)
  } finally {
    if (mine === seq) busy.value = false
  }
}
watch(q, () => { clearTimeout(timer); timer = setTimeout(load, 300) })
onMounted(load)
</script>

<style scoped>
.pick { padding: 0 0 8px; }
</style>
