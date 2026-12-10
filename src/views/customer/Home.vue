<template>
  <main class="page stack">
    <section>
      <p class="small muted">Selamat datang</p>
      <h2 class="headline">{{ session.profile?.name || session.username }}</h2>
    </section>

    <Loading v-if="loading" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reload">Muat ulang</button></p>
    <template v-else>
      <section class="card" :class="{ 'card--alert': over }">
        <p class="label muted">{{ unlimited ? 'Kredit terpakai' : 'Sisa limit kredit' }}</p>
        <p class="display" :class="{ brick: over }"><small class="rp">Rp</small>{{ money(unlimited ? d.credit.creditUsed : remaining) }}</p>
        <div v-if="!unlimited" class="bar" :class="{ 'bar--over': over }" role="img" :aria-label="`Terpakai ${pct}%`"><i :style="{ width: Math.min(100, pct) + '%' }" /></div>
        <div class="kpis">
          <div><p class="label muted">Limit</p><p class="title">{{ unlimited ? 'Tanpa limit' : rp(d.credit.creditLimit) }}</p></div>
          <div><p class="label muted">Terpakai</p><p class="title" :class="{ brick: over }">{{ rp(d.credit.creditUsed) }}</p></div>
        </div>
        <p v-if="over" class="small brick">Limit kredit terlampaui. Pesanan baru mungkin ditolak.</p>
      </section>

      <div class="actions">
        <RouterLink class="btn btn--lg" to="/p/katalog">Buat pesanan</RouterLink>
        <RouterLink class="btn btn--lg btn--secondary" to="/p/kirim">Jadwal kirim</RouterLink>
      </div>

      <section>
        <div class="section"><h3 class="label muted">Faktur terbaru</h3><RouterLink class="small" to="/p/tagihan">Semua</RouterLink></div>
        <div v-if="d.invoices.length" class="list">
          <RouterLink v-for="i in d.invoices" :key="i.code" class="item" :to="`/p/tagihan/${i.code}`">
            <div class="item__main"><p class="item__code">{{ i.code }}</p><p class="item__meta">{{ date(i.date) }}</p></div>
            <div class="item__end"><p class="title">{{ rp(i.total) }}</p><span class="pill" :class="invoiceClass(i.status)">{{ i.status }}</span></div>
          </RouterLink>
        </div>
        <p v-else class="empty">Belum ada faktur.</p>
      </section>

      <section>
        <div class="section"><h3 class="label muted">Promo aktif</h3><RouterLink class="small" to="/p/promo">Semua</RouterLink></div>
        <div v-if="d.promos.length" class="list">
          <RouterLink v-for="p in d.promos" :key="p.code" class="item" to="/p/promo">
            <div class="item__main"><p class="item__code">{{ p.name }}</p><p class="item__meta">{{ date(p.startDate) }} – {{ date(p.endDate) }}</p></div>
          </RouterLink>
        </div>
        <p v-else class="empty">Tidak ada promo saat ini.</p>
      </section>
    </template>
  </main>
</template>

<script setup>
import { computed } from 'vue'
import { api, rows } from '../../api.js'
import { rp, date, num } from '../../format.js'
import { session } from '../../session.js'
import Loading from '../../components/Loading.vue'
import { ensureProfile, invoiceClass, useAsync } from './common.js'

const { data: d, loading, error, reload } = useAsync(async () => {
  const [credit, invoices, promos] = await Promise.all([
    api.get('/mobile/customertransaction/credit-limit'),
    api.get('/mobile/customertransaction', { take: 3, sorts: [{ field: 'Date', direction: 'desc' }] }),
    api.get('/mobile/customerpromotion'),
    ensureProfile().catch(() => {})
  ])
  const today = new Date().setHours(0, 0, 0, 0)
  // The promo list is not date-filtered server-side.
  const active = rows(promos).filter((p) => (!p.endDate || new Date(p.endDate) >= today) && (!p.startDate || new Date(p.startDate) <= Date.now()))
  return { credit: credit ?? { creditLimit: 0, creditUsed: 0 }, invoices: rows(invoices), promos: active.slice(0, 3) }
})

const remaining = computed(() => d.value.credit.creditLimit - d.value.credit.creditUsed)
// A limit of 0 or less means no limit in the ERP.
const unlimited = computed(() => !(d.value.credit.creditLimit > 0))
const over = computed(() => !unlimited.value && remaining.value < 0)
const pct = computed(() => (d.value.credit.creditLimit > 0 ? Math.round((d.value.credit.creditUsed / d.value.credit.creditLimit) * 100) : 0))
const money = (n) => num(n < 0 ? -n : n).replace(/^/, n < 0 ? '-' : '')
</script>

<style scoped>
.card { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.rp { font-size: 13px; color: var(--secondary); font-weight: 400; margin-right: 4px; }
.bar { height: 8px; background: var(--rule); }
.bar i { display: block; height: 100%; background: var(--primary); }
.bar--over i { background: var(--vermilion); }
.kpis { gap: 8px; }
</style>
