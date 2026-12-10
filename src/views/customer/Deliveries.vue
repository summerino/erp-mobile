<template>
  <main class="page stack">
    <div class="tabs" role="tablist">
      <button v-for="t in tabList" :key="t" role="tab" :aria-selected="tab === t" @click="tab = t; reset()">{{ t }}</button>
    </div>
    <Loading v-if="loading && !items.length" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reset">Coba lagi</button></p>
    <p v-else-if="!items.length" class="empty">{{ tab === tabList[0] ? 'Belum ada jadwal pengiriman.' : 'Belum ada riwayat pengiriman.' }}</p>
    <div v-else class="list">
      <RouterLink v-for="d in items" :key="d.code" class="item" :to="`/p/kirim/${d.code}`">
        <div class="item__main">
          <p class="item__code">{{ d.code }}</p>
          <p class="item__meta">{{ date(d.date) }} · {{ d.warehouseName || d.warehouseCode || '–' }}</p>
          <p v-if="d.shippedBy" class="item__meta">Pengirim {{ d.shippedBy }}</p>
        </div>
        <div class="item__end"><p class="title">{{ rp(d.subTotal) }}</p></div>
      </RouterLink>
    </div>
    <button v-if="more && !loading" class="btn btn--secondary btn--block" @click="next">Muat lebih banyak</button>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { rp, date, isoDate } from '../../format.js'
import Loading from '../../components/Loading.vue'
import { usePaged } from './common.js'

const tabList = ['Akan datang', 'Riwayat']
const tab = ref(tabList[0])
const { items, loading, error, more, reset, next } = usePaged('/mobile/customerdeliveryschedule', () => {
  const today = isoDate()
  return tab.value === tabList[0]
    ? { filters: [{ field: 'Date', operator: 'gte', keyword: today }], sorts: [{ field: 'Date', direction: 'asc' }] }
    : { filters: [{ field: 'Date', operator: 'lt', keyword: today }], sorts: [{ field: 'Date', direction: 'desc' }] }
})
</script>
