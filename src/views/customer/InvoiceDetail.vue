<template>
  <main class="page stack">
    <Loading v-if="loading" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reload">Coba lagi</button></p>
    <template v-else>
      <section v-if="d.head" class="card stack">
        <div class="between"><div><p class="label muted">Faktur</p><p class="title">{{ d.head.code }}</p></div><span class="pill" :class="invoiceClass(d.head.status)">{{ d.head.status }}</span></div>
        <p class="small muted">{{ date(d.head.date) }}</p>
        <p class="between small"><span class="muted">Subtotal</span><span>{{ rp(d.head.subTotal) }}</span></p>
        <p v-if="d.head.finalDisc" class="between small"><span class="muted">Diskon</span><span>−{{ rp(d.head.finalDisc) }}</span></p>
        <p class="between small"><span class="muted">Pajak</span><span>{{ rp(d.head.taxAmount) }}</span></p>
        <p class="between title"><span>Total</span><span>{{ rp(d.head.total) }}</span></p>
      </section>
      <div class="section"><h3 class="label muted">Barang</h3></div>
      <p v-if="!d.items.length" class="empty">Tidak ada rincian.</p>
      <div v-else class="list">
        <div v-for="(l, n) in d.items" :key="n" class="line">
          <div class="between"><p class="item__code grow">{{ l.itemName }}</p><b>{{ rp(l.total) }}</b></div>
          <p class="small muted">{{ num(l.quantity) }} {{ l.unit }} × {{ rp(l.price) }}<template v-if="l.discount"> · diskon {{ rp(l.discount) }}</template></p>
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
import { invoiceClass, useAsync } from './common.js'

const code = useRoute().params.code
const { data: d, loading, error, reload } = useAsync(async () => {
  const [head, items] = await Promise.all([
    api.get('/mobile/customertransaction', { filters: [{ field: 'Code', operator: 'eq', keyword: code }], take: 1 }),
    api.get('/mobile/customertransaction/items', { code })
  ])
  return { head: rows(head)[0], items: rows(items) }
})
</script>

<style scoped>
.line { padding: 12px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; }
</style>
