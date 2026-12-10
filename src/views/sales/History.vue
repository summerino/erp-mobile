<template>
  <main class="page stack">
    <div class="tabs" role="tablist">
      <button v-for="t in TABS" :key="t.id" role="tab" type="button" :aria-selected="tab === t.id" @click="tab = t.id">{{ t.label }}</button>
    </div>

    <label v-if="tab === 'visit'" class="field"><span>Tanggal</span><input v-model="day" class="input" type="date" /></label>
    <label v-else-if="tab === 'customer' || tab === 'product'" class="field"><span>Bulan</span><input v-model="month" class="input" type="month" /></label>

    <div v-if="list.length && sum != null" class="kpi">
      <p class="label muted">Total</p>
      <p class="kpi__value"><small>Rp</small>{{ num(Math.round(sum)) }}</p>
    </div>

    <Loading v-if="busy" />
    <div v-else-if="list.length" class="list">
      <component :is="r.open ? 'button' : 'div'" v-for="r in list" :key="r.key" type="button" class="item" @click="r.open && r.open()">
        <div class="item__main">
          <p class="item__code">{{ r.title }}</p>
          <p class="item__meta">{{ r.meta }}</p>
        </div>
        <span v-if="r.pill" class="pill" :class="r.pill.cls">{{ r.pill.text }}</span>
        <span v-else class="item__end title">{{ r.end }}</span>
      </component>
    </div>
    <p v-else class="empty">Belum ada data.</p>

    <Sheet :open="!!sheet" :title="sheet?.title" @close="sheet = null">
      <Loading v-if="!sheet?.rows" />
      <div v-else class="s-sum">
        <div v-for="(x, i) in sheet.rows" :key="i"><span class="muted">{{ x[0] }}</span><span>{{ x[1] }}</span></div>
      </div>
    </Sheet>
  </main>
</template>

<script setup>
import { ref, watch } from 'vue'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import { api, rows } from '../../api.js'
import { rp, num, date, time, isoDate } from '../../format.js'
import { notify } from '../../toast.js'
import { visitPill, monthRange, thisMonth } from './sales.js'

const TABS = [
  { id: 'visit', label: 'Kunjungan' },
  { id: 'order', label: 'Order' },
  { id: 'payment', label: 'Tagihan' },
  { id: 'customer', label: 'Pelanggan' },
  { id: 'product', label: 'Produk' }
]
const tab = ref('visit')
const day = ref(isoDate())
const month = ref(thisMonth())
const list = ref([])
const sum = ref(null)
const busy = ref(false)
const sheet = ref(null)

async function openSheet(title, load) {
  sheet.value = { title, rows: null }
  try { sheet.value = { title, rows: await load() } } catch (e) { sheet.value = null; notify(e.message, true) }
}

// Sum rows by key: the history endpoints return one row per day, the screen shows one per customer or product.
const group = (rs, key, f) => Object.values(rs.reduce((m, r) => { const k = key(r); m[k] = m[k] ? f(m[k], r) : { ...r }; return m }, {}))
const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date))

const loaders = {
  async visit() {
    const rs = rows(await api.get('/mobile/visitorder/logByDate', { date: day.value }))
    return [rs.map((l) => ({
      key: l.code, title: l.custName || l.custCode, meta: `${l.custCode} · ${time(l.startTime)}–${time(l.endTime)}${l.scheduled ? '' : ' · luar rute'}`, pill: visitPill(l),
      open: () => openSheet(l.custName || l.custCode, async () => {
        const d = await api.get('/mobile/visitorder/detailVisitLog', { code: l.code })
        return [['Kode', d.code], ['Mulai', time(d.startTime)], ['Selesai', time(d.endTime)], ['Total order', rp(d.total)],
          ['Luar rute', d.unscheduledVisitReasonName || '–'], ['Tidak berkunjung', d.noVisitReasonName || '–'], ['Tidak ada order', d.noOrderReasonName || '–']]
      })
    })), null]
  },
  async order() {
    const rs = rows(await api.get('/mobile/visitorder/orderHeader')).sort(byDateDesc)
    return [rs.map((o) => ({
      key: o.code, title: o.custName || o.custCode, meta: `${o.code} · ${date(o.date)}${o.salesOrderCode ? ' · ' + o.salesOrderCode : ''}`, end: rp(o.total),
      open: () => openSheet(o.code, async () => {
        const ds = rows(await api.get('/mobile/visitorder/orderDetailRequest', { code: o.code }))
        return [...ds.flatMap((d) => [[`${num(d.qty)} ${d.unitName || ''} ${d.itemName}`, rp(d.total)], ...(d.freeGoods || []).map((f) => [`  Bonus ${num(f.qty)} ${f.itemName}`, rp(0)])]),
          ['PPN', rp(o.taxAmount)], ['Dibayar', rp(o.paidAmount)], ['Total', rp(o.total)]]
      })
    })), rs.reduce((s, o) => s + (o.total || 0), 0)]
  },
  async payment() {
    const rs = rows(await api.get('/mobile/visitorder/payment')).sort(byDateDesc)
    return [rs.map((p) => ({
      key: p.code, title: p.custName || p.custCode, meta: `${p.transCode} · ${date(p.date)} · ${p.coaName || ''}`,
      ...(p.notesFailCollect && !p.amount ? { pill: { text: 'Gagal', cls: 'pill--late' } } : { end: rp(p.amount) })
    })), rs.reduce((s, p) => s + (p.amount || 0), 0)]
  },
  async customer() {
    const [startDate, endDate] = monthRange(month.value)
    const rs = group(rows(await api.get('/mobile/transactionhistory/by-customer', { startDate, endDate })), (r) => r.customerId, (a, r) => ({ ...a, total: a.total + r.total }))
    return [rs.sort((a, b) => b.total - a.total).map((r) => ({ key: r.customerId, title: r.customerName, meta: r.customerId, end: rp(r.total) })), rs.reduce((s, r) => s + r.total, 0)]
  },
  async product() {
    const [startDate, endDate] = monthRange(month.value)
    const rs = group(rows(await api.get('/mobile/transactionhistory/by-product', { startDate, endDate })), (r) => `${r.itemId}|${r.unit}`, (a, r) => ({ ...a, total: a.total + r.total, quantity: a.quantity + r.quantity }))
    return [rs.sort((a, b) => b.total - a.total).map((r) => ({ key: `${r.itemId}|${r.unit}`, title: r.itemName, meta: `${num(r.quantity)} ${r.unit || ''}`, end: rp(r.total) })), rs.reduce((s, r) => s + r.total, 0)]
  }
}

let seq = 0
async function load() {
  const mine = ++seq
  busy.value = true
  try {
    const [l, s] = await loaders[tab.value]()
    if (mine === seq) { list.value = l; sum.value = s }
  } catch (e) {
    if (mine === seq) { list.value = []; sum.value = null }
    notify(e.message, true)
  } finally {
    if (mine === seq) busy.value = false
  }
}
watch([tab, day, month], load, { immediate: true })
</script>
