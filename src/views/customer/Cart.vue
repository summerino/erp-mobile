<template>
  <main class="page stack">
    <p v-if="!cart.lines.length" class="empty">Keranjang kosong. <RouterLink to="/p/katalog">Pilih produk</RouterLink></p>
    <template v-else>
      <p v-if="promoFail" class="notice">Promo belum dapat dimuat. Harga di bawah belum memuat diskon.</p>
      <p v-if="overLimit" class="notice notice--error">Total melebihi sisa limit kredit ({{ rp(remaining) }}). Pesanan bisa ditolak.</p>

      <div class="list">
        <div v-for="(l, i) in order.lines" :key="l.itemId" class="line">
          <div class="between">
            <div class="grow"><p class="item__code">{{ l.name }}</p><p class="item__meta">{{ l.initial }} · {{ rp(l.unitPrice) }} / {{ l.unitName }}</p></div>
            <Stepper :model-value="l.qty" :min="0" @update:model-value="setQty(l.itemId, $event)" />
          </div>
          <p v-if="l.qty > l.stock" class="small brick">Stok tersedia {{ num(l.stock) }} {{ l.unitName }}</p>
          <p v-for="d in l.discounts" :key="d.promoDetailId" class="small promo">{{ d.name }} · −{{ rp(d.amount * l.qty) }}</p>
          <p v-for="f in fg(l.itemId)" :key="f.promoCode + f.itemId" class="small promo">Gratis {{ num(f.qty) }} {{ f.unitName }} {{ f.itemName }}</p>
          <p class="between small"><span class="muted">{{ num(l.qty) }} {{ l.unitName }}</span><b>{{ rp(l.total) }}</b></p>
        </div>
      </div>

      <section class="card stack">
        <p class="between small"><span class="muted">Subtotal</span><span>{{ rp(gross) }}</span></p>
        <p v-if="order.disc" class="between small"><span class="muted">Diskon</span><span>−{{ rp(order.disc) }}</span></p>
        <p class="between small"><span class="muted">DPP</span><span>{{ rp(order.dpp) }}</span></p>
        <p class="between small"><span class="muted">Pajak {{ includeTax ? '(termasuk dalam harga)' : '' }}</span><span>{{ rp(order.taxAmount) }}</span></p>
        <p class="between title"><span>Total</span><span>{{ rp(order.total) }}</span></p>
        <button class="btn btn--lg btn--block" :disabled="busy || !ready" @click="submit">{{ busy ? 'Mengirim…' : 'Kirim pesanan' }}</button>
      </section>
    </template>
  </main>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api, ensureSaved, rows } from '../../api.js'
import { rp, num, isoDate } from '../../format.js'
import { notify } from '../../toast.js'
import Stepper from '../../components/Stepper.vue'
import { cart, setQty, clearCart } from './cart.js'
import { ensureProfile } from './common.js'
import { priceOrder } from './pricing.js'

const router = useRouter()
const busy = ref(false)
const ready = ref(false) // taxes and tax mode loaded; submitting before that would misprice
const includeTax = ref(false)
const taxRates = ref({}) // taxId -> percent
const promos = ref({}) // itemId -> { discounts, freeGoods }
const promoFail = ref(false)
const remaining = ref(Infinity)

const order = computed(() =>
  priceOrder(cart.lines.map((l) => ({ ...l, rate: taxRates.value[l.taxId] ?? 0, discounts: promos.value[l.itemId]?.discounts ?? [] })), includeTax.value)
)
const gross = computed(() => cart.lines.reduce((s, l) => s + l.unitPrice * l.qty, 0))
const overLimit = computed(() => order.value.total > remaining.value)
const fg = (id) => promos.value[id]?.freeGoods ?? []

async function loadPromos() {
  const snapshot = cart.lines.map((l) => ({ ...l }))
  try {
    const out = await Promise.all(snapshot.map(async (l) => {
      const p = { itemId: l.itemId, itemCatId: l.categoryId, qty: l.qty, unitId: l.unitId }
      const [d, f] = await Promise.all([api.get('/mobile/customerorder/promotion-discount', p), api.get('/mobile/customerorder/promotion-freegood', p)])
      return [l.itemId, { discounts: rows(d), freeGoods: rows(f) }]
    }))
    promos.value = Object.fromEntries(out)
    promoFail.value = false
  } catch {
    promoFail.value = true
  }
}

onMounted(async () => {
  try {
    const taxIds = [...new Set(cart.lines.map((l) => l.taxId).filter(Boolean))]
    const [inc, credit, ...taxes] = await Promise.all([
      api.get('/mobile/customerorder/params'),
      api.get('/mobile/customertransaction/credit-limit'),
      ...taxIds.map((id) => api.get('/mobile/customerorder/tax', { taxId: id })),
      ensureProfile()
    ])
    includeTax.value = inc === true
    if (credit?.creditLimit > 0) remaining.value = credit.creditLimit - credit.creditUsed // 0 or less = no limit
    taxRates.value = Object.fromEntries(taxIds.map((id, i) => [id, taxes[i]?.rate ?? 0]))
    ready.value = true
  } catch (e) {
    notify(e.message, true)
  }
  loadPromos()
})

let timer
watch(() => cart.lines.map((l) => `${l.itemId}:${l.qty}`).join(), () => { clearTimeout(timer); timer = setTimeout(loadPromos, 400) })

async function submit() {
  busy.value = true
  const o = order.value
  const body = {
    header: {
      date: isoDate(), custCode: (await ensureProfile()).code, currCode: 'IDR', rate: 1,
      subTotal: o.subTotal, includeTax: includeTax.value, taxAmount: o.taxAmount, exemptTaxAmount: 0, total: o.total, dpp: o.dpp
    },
    details: o.lines.map((l) => ({
      itemId: l.itemId, uomId: l.uomId, unitId: l.unitId, qty: l.qty, unitPrice: l.unitPrice, disc: l.disc,
      taxId: l.taxId, taxAmount: l.taxAmount, exemptTaxAmount: 0, nettPrice: l.nettPrice, total: l.total, dpp: l.dpp,
      discounts: l.discounts.map((d) => ({ promoCode: d.promoCode, promoDetailId: d.promoDetailId, name: d.name, isPercentage: d.isPercentage, value: d.value, amount: d.amount })),
      freeGoods: fg(l.itemId).map((f) => ({ promoCode: f.promoCode, itemId: f.itemId, uomId: f.uomId, unitId: f.unitId, qty: f.qty, unitPrice: f.unitPrice }))
    }))
  }
  try {
    const r = ensureSaved(await api.post('/mobile/customerorder/insert-order', body))
    clearCart()
    notify(`Pesanan ${r.data} terkirim.`)
    router.replace('/p/pesanan')
  } catch (e) {
    notify(e.message, true)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.line { padding: 12px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
.promo { color: var(--primary); font-weight: 600; }
</style>
