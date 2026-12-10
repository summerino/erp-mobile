<template>
  <main class="page stack">
    <Loading v-if="loading" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reload">Coba lagi</button></p>
    <template v-else>
      <section v-if="d.head" class="card stack">
        <p class="label muted">Pengiriman</p>
        <p class="title">{{ d.head.code }}</p>
        <p class="small muted">{{ date(d.head.date) }} · Gudang {{ d.head.warehouseName || d.head.warehouseCode || '–' }}</p>
        <p v-if="d.head.transCode" class="small muted">Faktur {{ d.head.transCode }}</p>
        <p v-if="d.head.shippedBy" class="small muted">Pengirim {{ d.head.shippedBy }}</p>
      </section>
      <div class="section"><h3 class="label muted">Barang</h3></div>
      <p v-if="!d.items.length" class="empty">Tidak ada rincian.</p>
      <div v-else class="list">
        <div v-for="l in d.items" :key="l.lineNo" class="line">
          <div class="between"><p class="item__code grow">{{ l.itemName }}</p><b>{{ rp(l.total) }}</b></div>
          <p class="small muted">Kirim {{ num(l.qty) }} {{ l.unitName }} × {{ rp(l.nettPrice || l.unitPrice) }}</p>
          <p class="small muted">Dipesan {{ num(l.orderQty) }} · Sisa {{ num(l.outstandingQty) }}</p>
        </div>
      </div>
    </template>
  </main>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { api, rows } from '../../api.js'
import { rp, num, date } from '../../format.js'
import Loading from '../../components/Loading.vue'
import { useAsync } from './common.js'

const code = useRoute().params.code
const { data: d, loading, error, reload } = useAsync(async () => {
  const [head, items] = await Promise.all([
    api.get('/mobile/customerdeliveryschedule', { filters: [{ field: 'Code', operator: 'eq', keyword: code }], take: 1 }),
    api.get('/mobile/customerdeliveryschedule/detail', { code })
  ])
  return { head: rows(head)[0], items: rows(items) }
})
</script>

<style scoped>
.line { padding: 12px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; }
</style>
