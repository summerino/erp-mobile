<template>
  <main class="page">
    <div class="search"><input v-model.trim="q" class="input" type="search" placeholder="Cari produk" aria-label="Cari produk" /></div>

    <Loading v-if="loading && !items.length" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="fetch(true)">Coba lagi</button></p>
    <p v-else-if="!items.length" class="empty">Produk tidak ditemukan.</p>
    <div v-else class="list">
      <div v-for="it in items" :key="it.id" class="item">
        <div class="item__main">
          <p class="item__code">{{ it.name }}</p>
          <p class="item__meta">{{ it.initial }} · {{ it.categoryName || 'Tanpa kategori' }}</p>
          <p class="small"><b>{{ rp(it.sellPrice) }}</b> <span class="muted">/ {{ it.uomSellName || 'unit' }}</span></p>
          <p class="small" :class="stock(it) > 0 ? 'muted' : 'brick'">{{ stock(it) > 0 ? `Stok ${num(stock(it))} ${it.uomSellName || ''}` : 'Stok habis' }}</p>
        </div>
        <Stepper v-if="lineOf(it.id)" :model-value="lineOf(it.id).qty" :min="0" @update:model-value="setQty(it.id, $event)" />
        <button v-else class="btn" @click="addItem(it)">Tambah</button>
      </div>
    </div>
    <div v-if="more && !loading" class="section"><button class="btn btn--secondary btn--block" @click="fetch(false)">Muat lebih banyak</button></div>

    <RouterLink v-if="cartCount" to="/p/keranjang" class="bar btn btn--lg">
      <span>Keranjang · {{ cartCount }} produk</span><span>Lanjut</span>
    </RouterLink>
  </main>
</template>

<script setup>
import { ref, watch } from 'vue'
import { api, rows } from '../../api.js'
import { rp, num } from '../../format.js'
import Loading from '../../components/Loading.vue'
import Stepper from '../../components/Stepper.vue'
import { addItem, cartCount, lineOf, setQty } from './cart.js'

const PAGE = 30
const q = ref('')
const items = ref([])
const loading = ref(false)
const error = ref('')
const more = ref(false)
let seq = 0
let got = 0 // rows fetched, before hiding inactive ones

const stock = (it) => it.sellQtyAvailable ?? 0

async function fetch(reset) {
  const mine = ++seq
  loading.value = true
  error.value = ''
  try {
    const r = rows(await api.get('/mobile/item', { search: q.value, skip: reset ? 0 : got, take: PAGE }))
    if (mine !== seq) return
    const active = r.filter((i) => i.isActive !== false)
    items.value = reset ? active : items.value.concat(active)
    got = (reset ? 0 : got) + r.length
    more.value = r.length === PAGE
  } catch (e) {
    if (mine === seq) error.value = e.message
  } finally {
    if (mine === seq) loading.value = false
  }
}

let timer
watch(q, () => { clearTimeout(timer); timer = setTimeout(() => fetch(true), 300) }, { immediate: false })
fetch(true)
</script>

<style scoped>
.item { align-items: flex-start; cursor: default; }
.item:hover { background: none; }
.bar { position: fixed; left: 16px; right: 16px; bottom: calc(var(--nav) + 12px + env(safe-area-inset-bottom)); max-width: 688px; margin: 0 auto; justify-content: space-between; z-index: 5; }
</style>
