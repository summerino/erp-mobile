<template>
  <main class="page stack">
    <Loading v-if="loading" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reload">Coba lagi</button></p>
    <p v-else-if="!list.length" class="empty">Tidak ada promo aktif.</p>
    <div v-else class="list">
      <button v-for="p in list" :key="p.code" class="item" @click="open(p)">
        <div class="item__main">
          <p class="item__code">{{ p.name }}</p>
          <p class="item__meta">{{ date(p.startDate) }} – {{ date(p.endDate) }} · {{ applyToLabel(p.applyTo) }}</p>
        </div>
      </button>
    </div>

    <Sheet :open="!!sel" :title="sel?.name" @close="sel = null">
      <p v-if="sel?.content" class="small">{{ sel.content }}</p>
      <p class="small muted">Berlaku {{ date(sel?.startDate) }} – {{ date(sel?.endDate) }}</p>
      <Loading v-if="detailBusy" />
      <p v-else-if="detailError" class="notice notice--error">{{ detailError }}</p>
      <div v-else class="list">
        <div v-for="d in detail" :key="d.lineNo" class="line">
          <p class="item__code">{{ itemName(d.itemId) }}</p>
          <p class="small muted">{{ benefit(d) }}</p>
        </div>
      </div>
    </Sheet>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { api, rows } from '../../api.js'
import { date, rp, num } from '../../format.js'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import { applyToLabel, useAsync } from './common.js'

const { data: list, loading, error, reload } = useAsync(async () => {
  const today = new Date().setHours(0, 0, 0, 0)
  // The server does not filter by date, so hide ended and not-yet-started promos here.
  return rows(await api.get('/mobile/customerpromotion')).filter((p) => (!p.endDate || new Date(p.endDate) >= today) && (!p.startDate || new Date(p.startDate) <= Date.now()))
})

const sel = ref(null)
const detail = ref([])
const detailBusy = ref(false)
const detailError = ref('')
const names = ref({})
const itemName = (id) => (id ? names.value[id] ?? `Produk #${id}` : 'Semua produk')

// promoType meanings are not documented; show the value when there is one, else say it is tiered or free goods.
const benefit = (d) =>
  d.isPercentage && d.valuePercentage ? `Diskon ${num(d.valuePercentage)}%` : d.valueAmount ? `Potongan ${rp(d.valueAmount)}` : 'Bertingkat atau barang gratis, dihitung otomatis di keranjang'

async function open(p) {
  sel.value = p
  detail.value = []
  detailError.value = ''
  detailBusy.value = true
  try {
    detail.value = rows(await api.get('/mobile/customerpromotion/detail', { code: p.code }))
    const ids = [...new Set(detail.value.map((d) => d.itemId).filter((id) => id && !names.value[id]))]
    await Promise.all(ids.map(async (id) => {
      const it = rows(await api.get('/mobile/item', { filters: [{ field: 'Id', operator: 'eq', keyword: String(id) }], take: 1 }).catch(() => null))[0]
      if (it) names.value = { ...names.value, [id]: it.name }
    }))
  } catch (e) {
    detailError.value = e.message
  } finally {
    detailBusy.value = false
  }
}
</script>

<style scoped>
.line { padding: 10px 12px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; }
.item { align-items: flex-start; }
</style>
