<template>
  <main class="page stack">
    <Loading v-if="loading" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reload">Coba lagi</button></p>
    <template v-else>
      <section v-if="d.head" class="card stack">
        <div class="between"><div><p class="label muted">Pesanan</p><p class="title">{{ d.head.code }}</p></div><span class="pill" :class="orderMark(d.head.mark)[1]">{{ orderMark(d.head.mark)[0] }}</span></div>
        <p class="small muted">{{ date(d.head.date) }}<template v-if="d.head.salesOrderCode"> · SO {{ d.head.salesOrderCode }}</template></p>
        <p class="between small"><span class="muted">DPP</span><span>{{ rp(d.head.dpp) }}</span></p>
        <p class="between small"><span class="muted">Pajak</span><span>{{ rp(d.head.taxAmount) }}</span></p>
        <p class="between title"><span>Total</span><span>{{ rp(d.head.total) }}</span></p>
      </section>
      <div class="section"><h3 class="label muted">Barang</h3></div>
      <p v-if="!d.lines.length" class="empty">Tidak ada rincian.</p>
      <div v-else class="list">
        <div v-for="l in d.lines" :key="l.id ?? l.lineNo" class="line">
          <div class="between"><p class="item__code grow">{{ l.itemName }}</p><b>{{ rp(l.total) }}</b></div>
          <p class="small muted">{{ num(l.qty) }} {{ l.unitName }} × {{ rp(l.unitPrice) }}</p>
          <p v-for="x in l.discounts ?? []" :key="x.promoDetailId" class="small promo">{{ x.name }}</p>
          <p v-for="f in l.freeGoods ?? []" :key="f.itemId + f.promoCode" class="small promo">Gratis {{ num(f.qty) }} {{ f.unitName }} {{ f.itemName }}</p>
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
import { orderMark, useAsync } from './common.js'

const code = useRoute().params.code
const { data: d, loading, error, reload } = useAsync(async () => {
  const [head, lines] = await Promise.all([
    api.get('/mobile/customerorder/order-header', { filters: [{ field: 'Code', operator: 'eq', keyword: code }], take: 1 }),
    api.get('/mobile/customerorder/order-detail', { orderCode: code })
  ])
  return { head: rows(head)[0], lines: rows(lines) }
})
</script>

<style scoped>
.line { padding: 12px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; }
.promo { color: var(--primary); font-weight: 600; }
</style>
