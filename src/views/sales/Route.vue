<template>
  <main class="page">
    <div class="search">
      <input v-model="q" class="input" type="search" placeholder="Cari pelanggan di rute" aria-label="Cari pelanggan di rute" />
    </div>
    <Loading v-if="!data && !failed" />
    <p v-else-if="failed" class="notice notice--error">{{ failed }}</p>
    <template v-else>
      <div class="section">
        <h2 class="label muted">Rute hari ini</h2>
        <span class="small muted">{{ doneCount }}/{{ data.planned.length }} selesai</span>
      </div>
      <div v-if="planned.length" class="list">
        <RouterLink v-for="c in planned" :key="c.id" :to="link(c.custCode, c.code)" class="item">
          <div class="item__main">
            <p class="item__code">{{ c.customerName }}</p>
            <p class="item__meta">{{ c.custCode }} · {{ c.address || c.areaName1 || '–' }}<template v-if="c.replacemanName"> · ganti {{ c.replacemanName }}</template></p>
          </div>
          <span class="pill" :class="visitPill(c.log).cls">{{ visitPill(c.log).text }}</span>
        </RouterLink>
      </div>
      <p v-else class="empty">{{ q ? 'Tidak ada yang cocok.' : 'Tidak ada rute terjadwal hari ini.' }}</p>

      <template v-if="data.extra.length">
        <div class="section"><h2 class="label muted">Di luar rute</h2></div>
        <div class="list">
          <div v-for="l in data.extra" :key="l.code" class="item">
            <div class="item__main">
              <p class="item__code">{{ l.custCode }}</p>
              <p class="item__meta">{{ time(l.startTime) }}–{{ time(l.endTime) }} · {{ rp(l.total) }}</p>
            </div>
            <span class="pill" :class="visitPill(l).cls">{{ visitPill(l).text }}</span>
          </div>
        </div>
      </template>
    </template>
    <div class="s-dock">
      <RouterLink to="/s/pelanggan" class="btn btn--lg btn--block">Kunjungan di luar rute</RouterLink>
    </div>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import { rp, time } from '../../format.js'
import { getTodayRoute, visitPill } from './sales.js'

const data = ref(null)
const failed = ref('')
const q = ref('')
const planned = computed(() => {
  const s = q.value.trim().toLowerCase()
  return data.value.planned.filter((c) => !s || `${c.customerName} ${c.custCode} ${c.address}`.toLowerCase().includes(s))
})
const doneCount = computed(() => data.value.planned.filter((c) => c.log).length)
const link = (cust, vo) => ({ path: `/s/kunjungan/${encodeURIComponent(cust)}`, query: { vo } })

onMounted(() => getTodayRoute().then((r) => (data.value = r), (e) => (failed.value = e.message)))
</script>
